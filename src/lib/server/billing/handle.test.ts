import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Kysely } from 'kysely';
import type { Database } from '$lib/server/db/types';
import { createTestDb } from '$lib/server/db/testDb';
import { BillingNotConfiguredError } from '$lib/server/notConfigured';
import { cancelBilling, handleBilling, type BillingDeps } from './handle';
import type { StripeLike, SubscriptionLike } from './stripe';

const ORIGIN = 'https://natalview.com';
const USER = { id: 'u1', email: 'u@example.com' };

let db: Kysely<Database>;
let n: number;
let stripe: {
	customers: { create: ReturnType<typeof vi.fn>; del: ReturnType<typeof vi.fn> };
	checkout: { sessions: { create: ReturnType<typeof vi.fn> } };
	billingPortal: { sessions: { create: ReturnType<typeof vi.fn> } };
	subscriptions: { list: ReturnType<typeof vi.fn>; cancel: ReturnType<typeof vi.fn> };
};
let managed: boolean;
let noStripe: boolean;

const deps = (): BillingDeps => ({
	db,
	stripe: () => {
		if (noStripe) throw new BillingNotConfiguredError('STRIPE_SECRET_KEY is not set');
		return stripe as unknown as StripeLike;
	},
	settings: () => ({ priceId: 'price_1', managed }),
	origins: [ORIGIN, 'http://localhost:5173']
});

beforeEach(async () => {
	db = await createTestDb();
	n = 0;
	managed = true;
	noStripe = false;
	for (const id of ['u1', 'u2']) {
		await db.insertInto('user' as never).values({ id, name: id, email: `${id}@example.com`, emailVerified: false, updatedAt: new Date() } as never).execute();
	}
	stripe = {
		customers: { create: vi.fn(async () => ({ id: `cus_${++n}` })), del: vi.fn(async () => ({})) },
		checkout: { sessions: { create: vi.fn(async () => ({ id: 'cs_1', url: 'https://checkout.stripe.com/c/1' })) } },
		billingPortal: { sessions: { create: vi.fn(async () => ({ url: 'https://billing.stripe.com/p/1' })) } },
		subscriptions: { list: vi.fn(async () => ({ data: [] as SubscriptionLike[] })), cancel: vi.fn(async () => ({})) }
	};
});

const row = (id = 'u1') => db.selectFrom('billing').selectAll().where('user_id', '=', id).executeTakeFirst();
const checkout = (body: unknown = { returnTo: '/ru/?x=1', locale: 'ru' }, user: typeof USER | null = USER, origin = ORIGIN) =>
	handleBilling('checkout', { user, origin, body }, deps());
const sub = (over: Partial<SubscriptionLike> = {}): SubscriptionLike => ({
	id: 'sub_1',
	status: 'active',
	created: 1,
	cancel_at_period_end: false,
	cancel_at: null,
	items: { data: [{ current_period_end: Math.floor(Date.now() / 1000) + 86400 }] },
	...over
});

describe('checkout', () => {
	it('answers 401 sign_in when signed out', async () => {
		expect(await checkout(undefined, null)).toEqual({ status: 401, body: { error: 'sign_in' } });
	});

	it('answers 409 has_plan for a user with an active plan', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_x', status: 'active', period_end: new Date(Date.now() + 86400000) }).execute();
		stripe.subscriptions.list.mockResolvedValue({ data: [sub()] });
		expect(await checkout()).toEqual({ status: 409, body: { error: 'has_plan' } });
		expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
	});

	// A lost webhook left the row behind Stripe: Stripe is read first, so a subscriber can't pay twice.
	it('reads Stripe first: a stale inactive row with an active subscription at Stripe answers 409 has_plan and heals', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_x', status: 'canceled', updated_at: new Date(Date.now() - 3600_000) }).execute();
		stripe.subscriptions.list.mockResolvedValue({ data: [sub()] });
		expect(await checkout()).toEqual({ status: 409, body: { error: 'has_plan' } });
		expect(stripe.subscriptions.list).toHaveBeenCalledWith({ customer: 'cus_x', status: 'all', limit: 10 });
		expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
		expect(await row()).toMatchObject({ status: 'active', subscription_id: 'sub_1' });
	});

	it('a stale active row whose plan ended at Stripe goes on to Checkout', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_x', status: 'active', period_end: new Date(Date.now() + 86400000) }).execute();
		stripe.subscriptions.list.mockResolvedValue({ data: [sub({ status: 'canceled' })] });
		expect((await checkout()).status).toBe(200);
		expect(stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
	});

	it('creates a customer and a managed-payments session on the first purchase', async () => {
		const r = await checkout();
		expect(r).toEqual({ status: 200, body: { url: 'https://checkout.stripe.com/c/1' } });
		expect(stripe.customers.create).toHaveBeenCalledWith({ email: 'u@example.com', metadata: { user_id: 'u1' } });
		expect(await row()).toMatchObject({ customer_id: 'cus_1', status: 'none' });
		expect(stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
		const params = stripe.checkout.sessions.create.mock.calls[0][0];
		expect(params).toEqual({
			mode: 'subscription',
			customer: 'cus_1',
			line_items: [{ price: 'price_1', quantity: 1 }],
			managed_payments: { enabled: true },
			client_reference_id: 'u1',
			metadata: { user_id: 'u1' },
			subscription_data: { metadata: { user_id: 'u1' } },
			success_url: 'https://natalview.com/ru/?x=1&checkout=done',
			cancel_url: 'https://natalview.com/ru/?x=1&checkout=cancel',
			locale: 'ru'
		});
		for (const forbidden of ['automatic_tax', 'tax_id_collection', 'payment_method_types', 'payment_method_configuration', 'adaptive_pricing', 'customer_update', 'invoice_creation', 'customer_update']) {
			expect(params).not.toHaveProperty(forbidden);
		}
		expect(params.subscription_data).not.toHaveProperty('invoice_settings');
		expect(params.subscription_data).not.toHaveProperty('default_tax_rates');
	});

	it('without managed payments sends automatic_tax and no managed_payments', async () => {
		managed = false;
		await checkout();
		const params = stripe.checkout.sessions.create.mock.calls[0][0];
		expect(params.automatic_tax).toEqual({ enabled: true });
		expect(params.customer_update).toEqual({ address: 'auto' });
		expect(params).not.toHaveProperty('managed_payments');
	});

	it('maps the locale, auto for uk', async () => {
		await checkout({ returnTo: '/', locale: 'uk' });
		expect(stripe.checkout.sessions.create.mock.calls[0][0].locale).toBe('auto');
		await checkout({ returnTo: '/', locale: 'pt' });
		expect(stripe.checkout.sessions.create.mock.calls[1][0].locale).toBe('pt');
	});

	it('reuses the stored customer on a second purchase', async () => {
		await checkout();
		await checkout();
		expect(stripe.customers.create).toHaveBeenCalledTimes(1);
		expect(stripe.checkout.sessions.create.mock.calls[1][0].customer).toBe('cus_1');
	});

	it('makes a new customer and retries once when the stored one was deleted at Stripe', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_gone', status: 'canceled' }).execute();
		stripe.checkout.sessions.create.mockRejectedValueOnce(Object.assign(new Error('No such customer'), { code: 'resource_missing', param: 'customer' }));
		const r = await checkout();
		expect(r.status).toBe(200);
		expect(stripe.customers.create).toHaveBeenCalledTimes(1);
		expect(stripe.checkout.sessions.create).toHaveBeenCalledTimes(2);
		expect(stripe.checkout.sessions.create.mock.calls[1][0].customer).toBe('cus_1');
		expect(await row()).toMatchObject({ customer_id: 'cus_1', status: 'none', subscription_id: null, period_end: null });
	});

	it('does not retry for another Stripe error, nor for resource_missing on another parameter', async () => {
		stripe.checkout.sessions.create.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'resource_missing', param: 'line_items[0][price]' }));
		await expect(checkout()).rejects.toThrow('x');
		expect(stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
	});

	it('answers 400 bad_request for a returnTo with a # part, so no birth data reaches Stripe', async () => {
		expect(await checkout({ returnTo: '/ru/?x=1#c=abc', locale: 'ru' })).toEqual({ status: 400, body: { error: 'bad_request' } });
		expect(await handleBilling('portal', { user: USER, origin: ORIGIN, body: { returnTo: '/#v1.abc', locale: 'en' } }, deps())).toEqual({ status: 400, body: { error: 'bad_request' } });
		expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
		expect(stripe.billingPortal.sessions.create).not.toHaveBeenCalled();
	});

	it('answers 400 bad_request for a bad returnTo, locale or body', async () => {
		for (const body of [{ returnTo: '//evil.com', locale: 'en' }, { returnTo: 'https://evil.com/', locale: 'en' }, { returnTo: '/', locale: 'xx' }, { returnTo: '/' }, null, 'x', []]) {
			expect(await checkout(body)).toEqual({ status: 400, body: { error: 'bad_request' } });
		}
		expect(await handleBilling('checkout', { user: USER, origin: ORIGIN, body: undefined }, deps())).toEqual({ status: 400, body: { error: 'bad_request' } });
		expect(stripe.customers.create).not.toHaveBeenCalled();
	});

	it('in local development takes the dev server on any localhost port, and nothing else', async () => {
		const dev = { ...deps(), origins: [ORIGIN, 'http://localhost:*'] };
		const at = (origin: string) => handleBilling('checkout', { user: USER, origin, body: { returnTo: '/', locale: 'en' } }, dev);
		expect((await at('http://localhost:5197')).status).toBe(200);
		expect(stripe.checkout.sessions.create.mock.calls[0][0].success_url).toBe('http://localhost:5197/?checkout=done');
		for (const origin of ['http://localhost.evil.com:5197', 'https://evil.com', 'http://127.0.0.1:5197']) expect((await at(origin)).status, origin).toBe(400);
		expect(stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
	});

	it('answers 400 bad_request when the request origin is not a trusted one', async () => {
		expect(await checkout(undefined, USER, 'https://evil.com')).toEqual({ status: 400, body: { error: 'bad_request' } });
		expect(await checkout({ returnTo: '/', locale: 'en' }, USER, 'https://evil.com')).toEqual({ status: 400, body: { error: 'bad_request' } });
		expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
	});

	it('answers 503 unavailable when Stripe gives no address', async () => {
		stripe.checkout.sessions.create.mockResolvedValueOnce({ id: 'cs', url: null });
		expect(await checkout()).toEqual({ status: 503, body: { error: 'unavailable' } });
	});
});

describe('portal', () => {
	const portal = (user: typeof USER | null = USER) => handleBilling('portal', { user, origin: ORIGIN, body: { returnTo: '/vedic/', locale: 'de' } }, deps());
	it('answers 401 signed out and 404 no_customer without a row', async () => {
		expect(await portal(null)).toEqual({ status: 401, body: { error: 'sign_in' } });
		expect(await portal()).toEqual({ status: 404, body: { error: 'no_customer' } });
	});
	it('opens the portal for the stored customer', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_9' }).execute();
		expect(await portal()).toEqual({ status: 200, body: { url: 'https://billing.stripe.com/p/1' } });
		expect(stripe.billingPortal.sessions.create).toHaveBeenCalledWith({ customer: 'cus_9', return_url: 'https://natalview.com/vedic/?portal=back', locale: 'de' });
	});
	it('answers 404 no_customer when Stripe says the customer is gone', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_9' }).execute();
		stripe.billingPortal.sessions.create.mockRejectedValueOnce(Object.assign(new Error('No such customer'), { code: 'resource_missing', param: 'customer' }));
		expect(await portal()).toEqual({ status: 404, body: { error: 'no_customer' } });
	});
	it('answers 400 for a bad returnTo', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_9' }).execute();
		expect(await handleBilling('portal', { user: USER, origin: ORIGIN, body: { returnTo: '//x', locale: 'de' } }, deps())).toEqual({ status: 400, body: { error: 'bad_request' } });
	});
});

describe('sync and status', () => {
	const run = (action: 'sync' | 'status', user: typeof USER | null = USER) => handleBilling(action, { user, origin: ORIGIN, body: undefined }, deps());
	const ago = (ms: number) => new Date(Date.now() - ms);
	it('answer 401 signed out', async () => {
		expect((await run('sync', null)).status).toBe(401);
		expect((await run('status', null)).status).toBe(401);
	});
	it('answer an inactive plan without a row, and sync does not call Stripe then', async () => {
		expect(await run('sync')).toEqual({ status: 200, body: { active: false, until: null, renews: false } });
		expect(await run('status')).toEqual({ status: 200, body: { active: false, until: null, renews: false } });
		expect(stripe.subscriptions.list).not.toHaveBeenCalled();
	});
	it('sync re-reads Stripe then answers the plan; status does not call Stripe', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', updated_at: ago(60_000) }).execute();
		const s = sub();
		stripe.subscriptions.list.mockResolvedValue({ data: [s] });
		const until = new Date(s.items.data[0].current_period_end * 1000).toISOString();
		expect(await run('status')).toEqual({ status: 200, body: { active: false, until: null, renews: false } });
		expect(stripe.subscriptions.list).not.toHaveBeenCalled();
		expect(await run('sync')).toEqual({ status: 200, body: { active: true, until, renews: true } });
		expect(stripe.subscriptions.list).toHaveBeenCalledWith({ customer: 'cus_5', status: 'all', limit: 10 });
		expect(await run('status')).toEqual({ status: 200, body: { active: true, until, renews: true } });
	});

	describe('sync: Stripe at most once in 10 seconds', () => {
		it('answers the stored plan without calling Stripe when the row was read under 10 s ago', async () => {
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'active', period_end: new Date(Date.now() + 86400000), updated_at: ago(5_000) }).execute();
			expect((await run('sync')).body).toMatchObject({ active: true });
			expect(stripe.subscriptions.list).not.toHaveBeenCalled();
		});
		it('calls Stripe again once an active row is 10 s old', async () => {
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'active', period_end: new Date(Date.now() + 86400000), updated_at: ago(11_000) }).execute();
			stripe.subscriptions.list.mockResolvedValue({ data: [sub()] });
			await run('sync');
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(1);
			await run('sync');
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(1);
		});
		// A webhook that came just before the return may have stored `incomplete`: that row must not hide the paid plan.
		it('an inactive row is always read again, however recently it was written', async () => {
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'incomplete', updated_at: ago(1_000) }).execute();
			stripe.subscriptions.list.mockResolvedValue({ data: [sub()] });
			expect((await run('sync')).body).toMatchObject({ active: true });
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(1);
		});
		it('an inactive row keeps being read on every sync while it stays inactive', async () => {
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'none', updated_at: ago(1_000) }).execute();
			await run('sync');
			await run('sync');
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(2);
		});
		// The return from Checkout comes back in seconds (at once in local development): its sync must read Stripe.
		it('right after a first Checkout, the sync on the return reads Stripe', async () => {
			await checkout();
			stripe.subscriptions.list.mockResolvedValue({ data: [sub()] });
			expect((await run('sync')).body).toMatchObject({ active: true });
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(1);
		});
		it('right after a Checkout that read Stripe first, the sync on the return reads it again', async () => {
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'canceled', updated_at: ago(3600_000) }).execute();
			await checkout();
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(1);
			stripe.subscriptions.list.mockResolvedValue({ data: [sub()] });
			expect((await run('sync')).body).toMatchObject({ active: true });
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(2);
		});
		it('right after opening the portal, the sync on the return reads Stripe', async () => {
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'active', period_end: new Date(Date.now() + 86400000), updated_at: ago(1_000) }).execute();
			await handleBilling('portal', { user: USER, origin: ORIGIN, body: { returnTo: '/', locale: 'en' } }, deps());
			stripe.subscriptions.list.mockResolvedValue({ data: [sub({ cancel_at_period_end: true })] });
			expect((await run('sync')).body).toMatchObject({ active: true, renews: false });
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(1);
		});
	});

	// A renewal's webhook was lost: the stored period has ended. The status reads Stripe before answering.
	describe('status: a plan past its stored end is read again', () => {
		const later = sub();
		const until = new Date(later.items.data[0].current_period_end * 1000).toISOString();
		it('re-reads Stripe for an entitled row past its period end, read over 60 s ago', async () => {
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'active', period_end: ago(3600_000), updated_at: ago(120_000) }).execute();
			stripe.subscriptions.list.mockResolvedValue({ data: [later] });
			expect(await run('status')).toEqual({ status: 200, body: { active: true, until, renews: true } });
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(1);
		});
		it('does not within 60 s of the last read, and answers the stored row', async () => {
			const end = ago(3600_000);
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'active', period_end: end, updated_at: ago(30_000) }).execute();
			expect(await run('status')).toEqual({ status: 200, body: { active: true, until: end.toISOString(), renews: true } });
			expect(stripe.subscriptions.list).not.toHaveBeenCalled();
		});
		it('does not for a row still inside its period, nor for one not entitled', async () => {
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'active', period_end: new Date(Date.now() + 86400000), updated_at: ago(3600_000) }).execute();
			await db.insertInto('billing').values({ user_id: 'u2', customer_id: 'cus_6', status: 'canceled', period_end: ago(3600_000), updated_at: ago(3600_000) }).execute();
			await run('status');
			await run('status', { id: 'u2', email: 'u2@example.com' });
			expect(stripe.subscriptions.list).not.toHaveBeenCalled();
		});
		it('falls back to the stored row when Stripe fails, logging the kind only', async () => {
			const end = ago(3600_000);
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'active', period_end: end, updated_at: ago(120_000) }).execute();
			stripe.subscriptions.list.mockRejectedValue(Object.assign(new Error('secret cus_5 u@example.com'), { code: 'api_error' }));
			const log = vi.spyOn(console, 'error').mockImplementation(() => {});
			expect(await run('status')).toEqual({ status: 200, body: { active: true, until: end.toISOString(), renews: true } });
			const logged = JSON.stringify(log.mock.calls);
			expect(logged).toContain('api_error');
			expect(logged).not.toContain('cus_5');
			expect(logged).not.toContain('u@example.com');
			log.mockRestore();
		});
		it('after a failed read, does not try Stripe again on every status call (the attempt is recorded)', async () => {
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'active', period_end: ago(3600_000), updated_at: ago(120_000) }).execute();
			stripe.subscriptions.list.mockRejectedValue(Object.assign(new Error('down'), { code: 'api_error' }));
			const log = vi.spyOn(console, 'error').mockImplementation(() => {});
			await run('status');
			await run('status');
			await run('status');
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(1);
			log.mockRestore();
		});
		it('tries Stripe again 60 s after a failed read', async () => {
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'active', period_end: ago(3600_000), updated_at: ago(120_000) }).execute();
			stripe.subscriptions.list.mockRejectedValue(Object.assign(new Error('down'), { code: 'api_error' }));
			const log = vi.spyOn(console, 'error').mockImplementation(() => {});
			await run('status');
			await db.updateTable('billing').set({ updated_at: ago(61_000) }).where('user_id', '=', 'u1').execute();
			await run('status');
			expect(stripe.subscriptions.list).toHaveBeenCalledTimes(2);
			log.mockRestore();
		});
		it('answers the stored row when Stripe is not set up', async () => {
			noStripe = true;
			await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5', status: 'active', period_end: ago(3600_000), updated_at: ago(120_000) }).execute();
			const log = vi.spyOn(console, 'error').mockImplementation(() => {});
			expect((await run('status')).status).toBe(200);
			log.mockRestore();
		});
	});
});

describe('cancelBilling', () => {
	it('returns without calling Stripe when there is no row, even setting it up', async () => {
		const getter = vi.fn(() => stripe as unknown as StripeLike);
		await cancelBilling(getter, db, 'u1');
		await cancelBilling(stripe as unknown as StripeLike, db, 'u1');
		expect(getter).not.toHaveBeenCalled();
		expect(stripe.subscriptions.list).not.toHaveBeenCalled();
	});
	it('cancels live subscriptions, skips ended ones, then deletes the customer', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5' }).execute();
		stripe.subscriptions.list.mockResolvedValue({
			data: [sub({ id: 's1' }), sub({ id: 's2', status: 'canceled' }), sub({ id: 's3', status: 'incomplete_expired' }), sub({ id: 's4', status: 'past_due' })]
		});
		await cancelBilling(stripe as unknown as StripeLike, db, 'u1');
		expect(stripe.subscriptions.cancel.mock.calls.map((c) => c[0])).toEqual(['s1', 's4']);
		expect(stripe.customers.del).toHaveBeenCalledWith('cus_5');
	});
	it('goes on when the customer is already gone at Stripe', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5' }).execute();
		stripe.subscriptions.list.mockRejectedValue(Object.assign(new Error('No such customer'), { code: 'resource_missing', param: 'customer' }));
		await expect(cancelBilling(stripe as unknown as StripeLike, db, 'u1')).resolves.toBeUndefined();
		expect(stripe.subscriptions.cancel).not.toHaveBeenCalled();
	});
	it('throws when a cancel fails, and keeps the customer', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5' }).execute();
		stripe.subscriptions.list.mockResolvedValue({ data: [sub()] });
		stripe.subscriptions.cancel.mockRejectedValue(new Error('down'));
		await expect(cancelBilling(stripe as unknown as StripeLike, db, 'u1')).rejects.toThrow('down');
		expect(stripe.customers.del).not.toHaveBeenCalled();
	});
	it('does not fail when deleting the customer fails, and logs only the kind', async () => {
		await db.insertInto('billing').values({ user_id: 'u1', customer_id: 'cus_5' }).execute();
		stripe.customers.del.mockRejectedValue(Object.assign(new Error('secret cus_5 u@example.com'), { code: 'api_error' }));
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		await expect(cancelBilling(stripe as unknown as StripeLike, db, 'u1')).resolves.toBeUndefined();
		expect(JSON.stringify(log.mock.calls)).not.toContain('cus_5');
		expect(JSON.stringify(log.mock.calls)).toContain('api_error');
		log.mockRestore();
	});
});
