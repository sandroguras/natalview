import { beforeEach, describe, expect, it, vi } from 'vitest';
import Stripe from 'stripe';
import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import { createTestDb } from '$lib/server/db/testDb';
import type { StripeLike } from './stripe';
import { handleWebhook } from './webhook';

const SECRET = 'whsec_test';
const real = new Stripe('sk_test_x');

let db: Kysely<Database>;
let list: ReturnType<typeof vi.fn>;
let stripe: StripeLike;
beforeEach(async () => {
	db = await createTestDb();
	list = vi.fn(async () => ({ data: [] }));
	// Real signature verification, a fake for the rest.
	stripe = { subscriptions: { list }, webhooks: real.webhooks } as unknown as StripeLike;
	await db.insertInto('user' as never).values({ id: 'u1', name: 'u', email: 'u@example.com', emailVerified: false, updatedAt: new Date() } as never).execute();
	await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_1', status: 'active' }).execute();
});

const signed = (type: string, object: unknown) => {
	const payload = JSON.stringify({ id: 'evt_1', object: 'event', type, data: { object } });
	return { payload, header: real.webhooks.generateTestHeaderString({ payload, secret: SECRET }) };
};
const run = (payload: string, header: string | null) => handleWebhook(payload, header, { stripe, db, secret: SECRET });

describe('handleWebhook', () => {
	it('rejects a missing or bad signature', async () => {
		const { payload } = signed('customer.subscription.updated', { customer: 'cus_1' });
		expect((await run(payload, null)).status).toBe(400);
		expect((await run(payload, 't=1,v1=bad')).status).toBe(400);
		expect(list).not.toHaveBeenCalled();
	});
	it.each(['checkout.session.completed', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'])(
		'syncs the customer on %s',
		async (type) => {
			const { payload, header } = signed(type, { customer: 'cus_1' });
			expect((await run(payload, header)).status).toBe(200);
			expect(list).toHaveBeenCalledWith({ customer: 'cus_1', status: 'all', limit: 10 });
			expect((await db.selectFrom('billing').select('status').executeTakeFirstOrThrow()).status).toBe('none');
		}
	);
	it('reads the customer from an expanded object', async () => {
		const { payload, header } = signed('customer.subscription.updated', { customer: { id: 'cus_1' } });
		expect((await run(payload, header)).status).toBe(200);
		expect(list).toHaveBeenCalledTimes(1);
	});
	it('acknowledges other events without syncing', async () => {
		const { payload, header } = signed('invoice.paid', { customer: 'cus_1' });
		expect((await run(payload, header)).status).toBe(200);
		expect(list).not.toHaveBeenCalled();
	});
	it('answers 500 when the sync fails so Stripe retries', async () => {
		list.mockRejectedValueOnce(new Error('down'));
		const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { payload, header } = signed('customer.subscription.updated', { customer: 'cus_1' });
		expect((await run(payload, header)).status).toBe(500);
		spy.mockRestore();
	});
});
