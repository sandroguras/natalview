import { beforeEach, describe, expect, it, vi } from 'vitest';

// Production behaviour (not dev); a fresh in-memory database stands in for DATABASE_URL.
const state = vi.hoisted(() => ({ env: {} as Record<string, string | undefined>, db: undefined as Promise<unknown> | undefined }));

vi.mock('$app/environment', () => ({ dev: false, building: false, browser: false, version: 'test' }));
vi.mock('$env/dynamic/private', () => ({
	get env() {
		return state.env;
	}
}));
vi.mock('$lib/server/db/db', async () => {
	const { createTestDb } = await import('$lib/server/db/testDb');
	return {
		getDb: () =>
			(state.db ??= createTestDb().then(async (db) => {
				await db.insertInto('user' as never).values({ id: 'u1', name: 'u', email: 'u@example.com', emailVerified: false, updatedAt: new Date() } as never).execute();
				return db;
			}))
	};
});

import { GET, PUT } from './+server';

type Handler = (event: unknown) => Promise<Response>;
const USER = { id: 'u1', email: 'u@example.com' };
const call = (handler: unknown, user: typeof USER | null, init: RequestInit = {}) =>
	(handler as Handler)({ locals: { user }, request: new Request('https://natalview.com/api/people', init) });

beforeEach(() => {
	state.env = { PEOPLE_DATA_KEY: Buffer.alloc(32, 9).toString('base64') };
	state.db = undefined;
});

describe('/api/people', () => {
	it('every answer is marked private, no-store: 200, 401, 409, 413 and 503', async () => {
		const answers = [
			await call(GET, USER),
			await call(GET, null),
			await call(PUT, null, { method: 'PUT', body: '{}' }),
			await call(PUT, USER, { method: 'PUT', body: JSON.stringify({ people: [], version: 0 }) }),
			await call(PUT, USER, { method: 'PUT', body: JSON.stringify({ people: [], version: 0 }) }),
			await call(PUT, USER, { method: 'PUT', headers: { 'content-length': String(300 * 1024) }, body: '{}' })
		];
		state.env = {};
		answers.push(await call(GET, USER));
		expect(answers.map((r) => r.status)).toEqual([200, 401, 401, 200, 409, 413, 503]);
		for (const r of answers) expect(r.headers.get('cache-control')).toBe('private, no-store');
	});

	it('a malformed PEOPLE_DATA_KEY answers 503 { error: unavailable }, not a crash', async () => {
		state.env = { PEOPLE_DATA_KEY: 'not-32-bytes' };
		const r = await call(GET, USER);
		expect(r.status).toBe(503);
		expect(await r.json()).toEqual({ error: 'unavailable' });
	});
});
