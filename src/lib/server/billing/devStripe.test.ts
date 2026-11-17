import { describe, expect, it } from 'vitest';
import { createDevStripe } from './devStripe';

const checkout = (s: ReturnType<typeof createDevStripe>, customer: string) =>
	s.checkout.sessions.create({ customer, success_url: 'https://x/ok', cancel_url: 'https://x/no' });
const first = async (s: ReturnType<typeof createDevStripe>, customer: string) =>
	(await s.subscriptions.list({ customer, status: 'all', limit: 10 })).data[0];

describe('devStripe', () => {
	it('checkout returns the success address and starts a 30 day subscription', async () => {
		const s = createDevStripe();
		const { id } = await s.customers.create({});
		const session = await checkout(s, id);
		expect(session.url).toBe('https://x/ok');
		const sub = await first(s, id);
		expect(sub.status).toBe('active');
		const left = sub.items.data[0].current_period_end - Date.now() / 1000;
		expect(left).toBeGreaterThan(29 * 86400);
		expect(left).toBeLessThanOrEqual(30 * 86400);
	});
	it('the portal sets cancel at period end and returns the return address', async () => {
		const s = createDevStripe();
		const { id } = await s.customers.create({});
		await checkout(s, id);
		const portal = await s.billingPortal.sessions.create({ customer: id, return_url: 'https://x/back' });
		expect(portal.url).toBe('https://x/back');
		expect(await first(s, id)).toMatchObject({ status: 'active', cancel_at_period_end: true });
	});
	it('cancel ends the subscription at once', async () => {
		const s = createDevStripe();
		const { id } = await s.customers.create({});
		await checkout(s, id);
		await s.subscriptions.cancel((await first(s, id)).id);
		expect((await first(s, id)).status).toBe('canceled');
	});
	it('deleting the customer ends its subscription at once', async () => {
		const s = createDevStripe();
		const { id } = await s.customers.create({});
		await checkout(s, id);
		await s.customers.del(id);
		expect((await first(s, id)).status).toBe('canceled');
	});
	// A dev server restart keeps the PGlite database: a new process must not hand out a customer id stored already.
	it('gives each instance its own ids', async () => {
		const a = createDevStripe();
		const b = createDevStripe();
		const [ca, cb] = [(await a.customers.create({})).id, (await b.customers.create({})).id];
		expect(ca).toMatch(/^cus_dev_\w+_1$/);
		expect(ca).not.toBe(cb);
		await checkout(a, ca);
		await checkout(b, cb);
		expect((await first(a, ca)).id).not.toBe((await first(b, cb)).id);
	});
	it('has no webhooks', async () => {
		await expect(createDevStripe().webhooks.constructEventAsync('{}', 'h', 's')).rejects.toThrow();
	});
});
