import { beforeEach, describe, expect, it } from 'vitest';
import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import { createTestDb } from '$lib/server/db/testDb';
import { planOf } from './plan';

const NOW = new Date('2026-11-17T12:00:00Z');
const day = (n: number) => new Date(NOW.getTime() + n * 86400000);
const hours = (n: number) => new Date(NOW.getTime() + n * 3600000);

let db: Kysely<Database>;
beforeEach(async () => {
	db = await createTestDb();
	await db.insertInto('user' as never).values({ id: 'u1', name: 'u', email: 'u@example.com', emailVerified: false, updatedAt: new Date() } as never).execute();
});

const put = (status: string, period_end: Date | null, cancel = false) =>
	db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_1', status, period_end, cancel_at_period_end: cancel }).execute();

describe('planOf', () => {
	it('is inactive without a row', async () => {
		expect(await planOf(db, 'u1', NOW)).toEqual({ active: false });
	});
	it('is active and renewing for an active subscription', async () => {
		await put('active', day(1));
		expect(await planOf(db, 'u1', NOW)).toEqual({ active: true, until: day(1), renews: true });
	});
	it('does not renew when it is set to cancel at period end', async () => {
		await put('active', day(1), true);
		expect(await planOf(db, 'u1', NOW)).toMatchObject({ active: true, renews: false });
	});
	it('stays active while a payment is past due inside the period', async () => {
		await put('past_due', day(1));
		expect(await planOf(db, 'u1', NOW)).toMatchObject({ active: true });
	});
	it('is inactive when canceled', async () => {
		await put('canceled', day(1));
		expect(await planOf(db, 'u1', NOW)).toEqual({ active: false });
	});
	it('is inactive when the period has ended, past the grace', async () => {
		await put('active', day(-3));
		expect(await planOf(db, 'u1', NOW)).toEqual({ active: false });
	});
	// A renewal's webhook may come late or not at all: a plan set to renew stays on for 48 hours past its end.
	it('stays active 47 hours past the period end of a renewing plan', async () => {
		await put('active', hours(-47));
		expect(await planOf(db, 'u1', NOW)).toEqual({ active: true, until: hours(-47), renews: true });
	});
	it('is inactive 49 hours past the period end of a renewing plan', async () => {
		await put('active', hours(-49));
		expect(await planOf(db, 'u1', NOW)).toEqual({ active: false });
	});
	it('keeps the grace for trialing and past_due too, not for canceled', async () => {
		for (const [status, active] of [['trialing', true], ['past_due', true], ['canceled', false], ['none', false]] as const) {
			await db.deleteFrom('billing').execute();
			await put(status, hours(-1));
			expect((await planOf(db, 'u1', NOW)).active, status).toBe(active);
		}
	});
	it('gives no grace to a plan set to cancel at period end', async () => {
		await put('active', hours(-1), true);
		expect(await planOf(db, 'u1', NOW)).toEqual({ active: false });
	});
});
