import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import { isNotConfigured } from '$lib/server/notConfigured';
import { cleanPeople, readPeople, writePeople } from './repo';

/** The most a request body may be, in bytes. */
export const MAX_BODY = 256 * 1024;

export interface PeopleDeps {
	db: Kysely<Database>;
	key: Uint8Array;
}

export type PeopleResponse = { status: number; body: unknown };

/** GET and PUT on /api/people, without SvelteKit: `body` is the raw request text (null when there is none). */
export async function handlePeople(
	method: string,
	body: string | null,
	user: { id: string } | null | undefined,
	deps: PeopleDeps
): Promise<PeopleResponse> {
	if (!user) return { status: 401, body: { error: 'unauthorized' } };
	try {
		if (method === 'GET') return { status: 200, body: await readPeople(deps.db, user.id, deps.key) };
		if (method !== 'PUT') return { status: 405, body: { error: 'method not allowed' } };

		if (body !== null && Buffer.byteLength(body) > MAX_BODY) return { status: 413, body: { error: 'too large' } };
		let parsed: { people?: unknown; version?: unknown };
		try {
			parsed = JSON.parse(body ?? '');
		} catch {
			return { status: 400, body: { error: 'bad request' } };
		}
		const people = cleanPeople(parsed?.people);
		const version = parsed?.version;
		if (!people || typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
			return { status: 400, body: { error: 'bad request' } };
		}
		const result = await writePeople(deps.db, user.id, deps.key, people, version);
		return result.ok ? { status: 200, body: { version: result.version } } : { status: 409, body: result.current };
	} catch (e) {
		if (isNotConfigured(e)) return { status: 503, body: { error: 'unavailable' } };
		throw e;
	}
}
