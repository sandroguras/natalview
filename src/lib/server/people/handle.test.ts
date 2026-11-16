import { beforeEach, describe, expect, it } from 'vitest';
import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import { createTestDb } from '$lib/server/db/testDb';
import { DbNotConfiguredError } from '$lib/server/notConfigured';
import { handlePeople } from './handle';
import { person } from './testPerson';

const KEY = new Uint8Array(32).fill(7);
const USER = { id: 'u1', email: 'u@example.com' };

let deps: { db: Kysely<Database>; key: Uint8Array };
beforeEach(async () => {
	const db = await createTestDb();
	await db.insertInto('user' as never).values({ id: 'u1', name: 'u', email: 'u@example.com', emailVerified: false, updatedAt: new Date() } as never).execute();
	deps = { db, key: KEY };
});

const put = (people: unknown, version: unknown) => JSON.stringify({ people, version });

describe('handlePeople', () => {
	it('401 without a user, for both methods', async () => {
		expect((await handlePeople('GET', null, null, deps)).status).toBe(401);
		expect((await handlePeople('PUT', put([], 0), null, deps)).status).toBe(401);
		expect((await handlePeople('GET', null, undefined as never, deps)).status).toBe(401);
	});

	it('GET answers the list and version', async () => {
		expect(await handlePeople('GET', null, USER, deps)).toEqual({ status: 200, body: { people: [], version: 0 } });
	});

	it('PUT saves and answers the new version; GET reads it back', async () => {
		const res = await handlePeople('PUT', put([person()], 0), USER, deps);
		expect(res).toEqual({ status: 200, body: { version: 1 } });
		const got = await handlePeople('GET', null, USER, deps);
		expect(got.body).toEqual({ people: [person()], version: 1 });
	});

	it('PUT at a stale version answers 409 with the current list', async () => {
		await handlePeople('PUT', put([person({ id: 'a' })], 0), USER, deps);
		const res = await handlePeople('PUT', put([person({ id: 'b' })], 0), USER, deps);
		expect(res).toEqual({ status: 409, body: { people: [person({ id: 'a' })], version: 1 } });
	});

	it('PUT cleans names', async () => {
		await handlePeople('PUT', put([person({ name: 'y'.repeat(50) })], 0), USER, deps);
		const got = await handlePeople('GET', null, USER, deps);
		expect((got.body as { people: { name: string }[] }).people[0].name).toHaveLength(40);
	});

	it('400 on bad bodies', async () => {
		for (const body of [null, 'not json', '[]', put('x', 0), put([], -1), put([], 1.5), put([], '0'), put([{ id: 1 }], 0)]) {
			expect((await handlePeople('PUT', body, USER, deps)).status).toBe(400);
		}
	});

	it('413 on a 300 KB body, before parsing', async () => {
		expect((await handlePeople('PUT', 'x'.repeat(300 * 1024), USER, deps)).status).toBe(413);
	});

	it('405 on other methods', async () => {
		expect((await handlePeople('DELETE', null, USER, deps)).status).toBe(405);
	});

	it('503 when the database is not configured', async () => {
		const broken = {
			get db(): never {
				throw new DbNotConfiguredError();
			},
			key: KEY
		};
		const res = await handlePeople('GET', null, USER, broken as never);
		expect(res).toEqual({ status: 503, body: { error: 'unavailable' } });
	});
});
