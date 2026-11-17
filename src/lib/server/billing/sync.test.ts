import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import { createTestDb } from '$lib/server/db/testDb';
import type { StripeLike, SubscriptionLike } from './stripe';
import { syncCustomer } from './sync';

const sub = (over: Partial<SubscriptionLike> & { end?: number | number[] } = {}): SubscriptionLike => {
	const { end = 2000, ...rest } = over;
	return {
		id: 'sub_1',
		status: 'active',
		created: 100,
		cancel_at_period_end: false,
		cancel_at: null,
		items: { data: [end].flat().map((current_period_end) => ({ current_period_end })) },
		...rest
	};
};

const fake = (data: SubscriptionLike[]) => {
	const list = vi.fn(async () => ({ data }));
	return { stripe: { subscriptions: { list } } as unknown as StripeLike, list };
};

let db: Kysely<Database>;
beforeEach(async () => {
	db = await createTestDb();
	await db.insertInto('user' as never).values({ id: 'u1', name: 'u', email: 'u@example.com', emailVerified: false, updatedAt: new Date() } as never).execute();
	await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_1' }).execute();
});

const row = () => db.selectFrom('billing').selectAll().where('user_id', '=', 'u1').executeTakeFirstOrThrow();

describe('syncCustomer', () => {
	it('stores an active subscription with its latest item period end', async () => {
		const { stripe, list } = fake([sub({ end: [2000, 3000] })]);
		await syncCustomer(stripe, db, 'cus_1');
		expect(list).toHaveBeenCalledWith({ customer: 'cus_1', status: 'all', limit: 10 });
		expect(await row()).toMatchObject({ subscription_id: 'sub_1', status: 'active', period_end: new Date(3000000), cancel_at_period_end: false });
	});
	it('marks cancel_at_period_end for either cancel flag', async () => {
		await syncCustomer(fake([sub({ cancel_at_period_end: true })]).stripe, db, 'cus_1');
		expect((await row()).cancel_at_period_end).toBe(true);
		await syncCustomer(fake([sub({ cancel_at: 5000 })]).stripe, db, 'cus_1');
		expect((await row()).cancel_at_period_end).toBe(true);
	});
	it('stores cancel_at as the period end when it comes before the items\' end', async () => {
		await syncCustomer(fake([sub({ cancel_at: 1500, end: 2000 })]).stripe, db, 'cus_1');
		expect(await row()).toMatchObject({ period_end: new Date(1500000), cancel_at_period_end: true });
	});
	it('keeps the items\' end when cancel_at is later', async () => {
		await syncCustomer(fake([sub({ cancel_at: 5000, end: 2000 })]).stripe, db, 'cus_1');
		expect(await row()).toMatchObject({ period_end: new Date(2000000), cancel_at_period_end: true });
	});
	it('prefers an active subscription over a canceled one', async () => {
		const { stripe } = fake([sub({ id: 'sub_old', status: 'canceled', created: 200, end: 9000 }), sub({ id: 'sub_new', created: 100 })]);
		await syncCustomer(stripe, db, 'cus_1');
		expect((await row()).subscription_id).toBe('sub_new');
	});
	it('takes the later period end between two entitled subscriptions', async () => {
		const { stripe } = fake([sub({ id: 'a', end: 2000 }), sub({ id: 'b', status: 'trialing', end: 4000 })]);
		await syncCustomer(stripe, db, 'cus_1');
		expect(await row()).toMatchObject({ subscription_id: 'b', status: 'trialing' });
	});
	it('with none entitled takes the newest and writes its status', async () => {
		const { stripe } = fake([sub({ id: 'a', status: 'canceled', created: 100 }), sub({ id: 'b', status: 'incomplete_expired', created: 300 })]);
		await syncCustomer(stripe, db, 'cus_1');
		expect(await row()).toMatchObject({ subscription_id: 'b', status: 'incomplete_expired' });
	});
	it('with no subscriptions writes status none and clears the ids', async () => {
		await syncCustomer(fake([sub()]).stripe, db, 'cus_1');
		await syncCustomer(fake([]).stripe, db, 'cus_1');
		expect(await row()).toMatchObject({ subscription_id: null, status: 'none', period_end: null, cancel_at_period_end: false });
	});
	it('ignores a customer without a billing row', async () => {
		const { stripe } = fake([sub()]);
		await expect(syncCustomer(stripe, db, 'cus_other')).resolves.toBeUndefined();
		expect((await row()).status).toBe('none');
	});
	it('writes none, with the subscription and period end cleared, when the customer is gone at Stripe', async () => {
		await syncCustomer(fake([sub()]).stripe, db, 'cus_1');
		const list = vi.fn(async () => {
			throw Object.assign(new Error('No such customer'), { code: 'resource_missing', param: 'customer' });
		});
		await syncCustomer({ subscriptions: { list } } as unknown as StripeLike, db, 'cus_1');
		expect(await row()).toMatchObject({ subscription_id: null, status: 'none', period_end: null, cancel_at_period_end: false });
	});
	it('still throws for another Stripe error', async () => {
		const list = vi.fn(async () => {
			throw Object.assign(new Error('down'), { code: 'api_error' });
		});
		await expect(syncCustomer({ subscriptions: { list } } as unknown as StripeLike, db, 'cus_1')).rejects.toThrow('down');
	});
});
