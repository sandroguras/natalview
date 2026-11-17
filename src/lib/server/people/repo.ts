import type { Kysely } from 'kysely';
import { isPerson, type Person } from '$lib/people/people';
import { seal, unseal } from '$lib/server/crypto/sealed';
import type { Database } from '$lib/server/db/types';

export const MAX_PEOPLE = 300;
export const MAX_NAME = 40;

export type PeopleState = { people: Person[]; version: number };

/**
 * The user's saved people and the version to send back with the next write ({ [], 0 } when nothing is saved yet).
 * The blob is sealed with the user's id bound in, so a row copied onto another user's doesn't open.
 */
export async function loadSealedPeople(db: Kysely<Database>, userId: string, key: Uint8Array): Promise<PeopleState> {
	const row = await db.selectFrom('people').select(['data', 'version']).where('user_id', '=', userId).executeTakeFirst();
	if (!row) return { people: [], version: 0 };
	return { people: JSON.parse(unseal(row.data, key, userId)) as Person[], version: row.version };
}

/**
 * Saves the list only if `version` is the stored one (0 = nothing stored yet), as version + 1. Otherwise nothing
 * changes and the current list comes back, so the caller can merge and retry.
 */
export async function storeSealedPeople(
	db: Kysely<Database>,
	userId: string,
	key: Uint8Array,
	people: Person[],
	version: number
): Promise<{ ok: true; version: number } | { ok: false; current: PeopleState }> {
	const data = seal(JSON.stringify(people), key, userId);
	const next = version + 1;
	const done =
		version === 0
			? await db
					.insertInto('people')
					.values({ user_id: userId, data, version: next, updated_at: new Date() })
					.onConflict((oc) => oc.column('user_id').doNothing())
					.executeTakeFirst()
			: await db
					.updateTable('people')
					.set({ data, version: next, updated_at: new Date() })
					.where('user_id', '=', userId)
					.where('version', '=', version)
					.executeTakeFirst();
	const changed = version === 0 ? (done as { numInsertedOrUpdatedRows?: bigint }).numInsertedOrUpdatedRows : (done as { numUpdatedRows: bigint }).numUpdatedRows;
	if (changed && changed > 0n) return { ok: true, version: next };
	return { ok: false, current: await loadSealedPeople(db, userId, key) };
}

/** The list if it is acceptable (at most 300 people, each a valid Person), with names trimmed to 40 characters and one "me" at most; otherwise null. */
export function cleanPeople(raw: unknown): Person[] | null {
	if (!Array.isArray(raw) || raw.length > MAX_PEOPLE || !raw.every(isPerson)) return null;
	let seenMe = false;
	return raw.map((p) => {
		const me = p.me === true && !seenMe;
		seenMe ||= me;
		return { ...p, name: p.name.trim().slice(0, MAX_NAME), me };
	});
}
