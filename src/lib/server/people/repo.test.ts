import { beforeEach, describe, expect, it } from 'vitest';
import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import { createTestDb } from '$lib/server/db/testDb';
import { person } from './testPerson';
import { cleanPeople, readPeople, writePeople } from './repo';

const KEY = new Uint8Array(32).fill(7);

let db: Kysely<Database>;
beforeEach(async () => {
	db = await createTestDb();
	await db.insertInto('user' as never).values({ id: 'u1', name: 'u', email: 'u@example.com', emailVerified: false, updatedAt: new Date() } as never).execute();
});

describe('readPeople / writePeople', () => {
	it('reads an empty list at version 0 when there is no row', async () => {
		expect(await readPeople(db, 'u1', KEY)).toEqual({ people: [], version: 0 });
	});

	it('round trip: write at version 0, read gives the list at version 1', async () => {
		const list = [person()];
		expect(await writePeople(db, 'u1', KEY, list, 0)).toEqual({ ok: true, version: 1 });
		expect(await readPeople(db, 'u1', KEY)).toEqual({ people: list, version: 1 });
	});

	it('a stale write fails and returns the first writer\'s list', async () => {
		await writePeople(db, 'u1', KEY, [person()], 0);
		const first = [person({ id: 'a' })];
		expect(await writePeople(db, 'u1', KEY, first, 1)).toEqual({ ok: true, version: 2 });
		const second = await writePeople(db, 'u1', KEY, [person({ id: 'b' })], 1);
		expect(second).toEqual({ ok: false, current: { people: first, version: 2 } });
	});

	it('a second write at version 0 conflicts', async () => {
		await writePeople(db, 'u1', KEY, [person()], 0);
		const again = await writePeople(db, 'u1', KEY, [], 0);
		expect(again.ok).toBe(false);
	});

	it('the stored data never contains the name in clear text', async () => {
		await writePeople(db, 'u1', KEY, [person()], 0);
		const row = await db.selectFrom('people').selectAll().executeTakeFirstOrThrow();
		expect(row.data).not.toContain('Zelda');
		expect(row.data).not.toContain('Testville');
	});

	it('deleting the user deletes the row', async () => {
		await writePeople(db, 'u1', KEY, [person()], 0);
		await db.deleteFrom('user' as never).where('id' as never, '=', 'u1' as never).execute();
		expect(await db.selectFrom('people').selectAll().execute()).toEqual([]);
	});
});

describe('cleanPeople', () => {
	it('rejects what is not an array', () => {
		expect(cleanPeople({})).toBeNull();
		expect(cleanPeople(null)).toBeNull();
	});
	it('rejects 301 people, accepts 300', () => {
		expect(cleanPeople(Array.from({ length: 301 }, (_, i) => person({ id: `p${i}` })))).toBeNull();
		expect(cleanPeople(Array.from({ length: 300 }, (_, i) => person({ id: `p${i}` })))).toHaveLength(300);
	});
	it('rejects an item without form.place', () => {
		const bad = person();
		(bad.form as unknown as { place: unknown }).place = undefined;
		expect(cleanPeople([person(), bad])).toBeNull();
	});
	it('trims a 50-character name to 40', () => {
		const [p] = cleanPeople([person({ name: `  ${'x'.repeat(50)}  ` })])!;
		expect(p.name).toBe('x'.repeat(40));
	});
	it('keeps only the first me', () => {
		const out = cleanPeople([person({ id: 'a', me: true }), person({ id: 'b', me: true }), person({ id: 'c' })])!;
		expect(out.map((p) => p.me)).toEqual([true, false, false]);
	});
});
