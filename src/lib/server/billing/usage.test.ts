import { beforeEach, describe, expect, it } from 'vitest';
import { sql, type Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import { createTestDb } from '$lib/server/db/testDb';
import { FREE_DAILY, giveBack, PLAN_DAILY, takeReading } from './usage';

const NOW = new Date('2026-11-17T12:00:00Z');
const later = (days: number) => new Date(NOW.getTime() + days * 86400000);

let db: Kysely<Database>;
beforeEach(async () => {
	db = await createTestDb();
	for (const id of ['u1', 'u2'])
		await db.insertInto('user' as never).values({ id, name: id, email: `${id}@example.com`, emailVerified: false, updatedAt: new Date() } as never).execute();
});

/** The stored days and counts as plain text, whatever the driver does with a date column. */
const rows = async () =>
	(await sql<{ user_id: string; day: string; count: number }>`select user_id, day::text as day, count from reading_usage order by user_id, day`.execute(db)).rows;

describe('daily limits', () => {
	it('are 3 for a free account and 30 for the plan', () => {
		expect([FREE_DAILY, PLAN_DAILY]).toEqual([3, 30]);
	});
});

describe('takeReading', () => {
	it('allows three takes at limit 3 and refuses the fourth', async () => {
		const got = [];
		for (let i = 0; i < 4; i++) got.push(await takeReading(db, 'u1', 3, NOW));
		expect(got).toEqual([true, true, true, false]);
		expect(await rows()).toEqual([{ user_id: 'u1', day: '2026-11-17', count: 3 }]);
	});

	it('lets exactly one of two simultaneous takes through when one is left', async () => {
		await takeReading(db, 'u1', 3, NOW);
		await takeReading(db, 'u1', 3, NOW);
		const got = await Promise.all([takeReading(db, 'u1', 3, NOW), takeReading(db, 'u1', 3, NOW)]);
		expect(got.filter(Boolean)).toHaveLength(1);
		expect((await rows())[0].count).toBe(3);
	});

	it('counts each user on their own', async () => {
		expect(await takeReading(db, 'u1', 1, NOW)).toBe(true);
		expect(await takeReading(db, 'u2', 1, NOW)).toBe(true);
		expect(await takeReading(db, 'u1', 1, NOW)).toBe(false);
	});

	it('starts again on the next UTC day', async () => {
		await takeReading(db, 'u1', 1, new Date('2026-11-17T23:59:59Z'));
		expect(await takeReading(db, 'u1', 1, new Date('2026-11-17T23:59:59Z'))).toBe(false);
		expect(await takeReading(db, 'u1', 1, new Date('2026-11-18T00:00:00Z'))).toBe(true);
	});

	it('deletes the rows of every user older than yesterday, and keeps yesterday', async () => {
		await takeReading(db, 'u1', 3, later(-3));
		await takeReading(db, 'u2', 3, later(-2));
		await takeReading(db, 'u2', 3, later(-1));
		await takeReading(db, 'u1', 3, NOW);
		expect((await rows()).map((r) => `${r.user_id} ${r.day}`)).toEqual(['u1 2026-11-17', 'u2 2026-11-16']);
	});
});

describe('giveBack', () => {
	it('returns a count so the next take works', async () => {
		await takeReading(db, 'u1', 1, NOW);
		expect(await takeReading(db, 'u1', 1, NOW)).toBe(false);
		await giveBack(db, 'u1', NOW);
		expect(await takeReading(db, 'u1', 1, NOW)).toBe(true);
	});

	it('never goes below 0, and does nothing without a row', async () => {
		await giveBack(db, 'u1', NOW);
		expect(await rows()).toEqual([]);
		await takeReading(db, 'u1', 3, NOW);
		await giveBack(db, 'u1', NOW);
		await giveBack(db, 'u1', NOW);
		expect((await rows())[0].count).toBe(0);
	});
});
