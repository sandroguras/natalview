import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ env: {} as Record<string, string | undefined> }));

vi.mock('$app/environment', () => ({ dev: false, building: false, browser: false, version: 'test' }));
vi.mock('$env/dynamic/private', () => ({
	get env() {
		return state.env;
	}
}));
vi.mock('$lib/server/db/db', () => ({ getDb: async () => ({}) }));

import { POST } from './+server';

const call = (body = '{}', signature: string | null = 't=1,v1=bad') =>
	(POST as unknown as (e: { request: Request }) => Promise<Response>)({
		request: new Request('https://natalview.com/api/billing/webhook', { method: 'POST', body, headers: signature ? { 'stripe-signature': signature } : {} })
	});

beforeEach(() => {
	state.env = {};
});

describe('/api/billing/webhook', () => {
	it('answers 503 unavailable without a signing secret', async () => {
		state.env = { STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_PRICE_ID: 'price_1' };
		const r = await call();
		expect([r.status, await r.json()]).toEqual([503, { error: 'unavailable' }]);
		expect(r.headers.get('cache-control')).toBe('private, no-store');
	});
	// A missing price id stops new Checkouts, not the webhook: renewals and cancels must still reach the site.
	it('works without STRIPE_PRICE_ID: a bad signature is checked and refused, not answered 503', async () => {
		state.env = { STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_test' };
		const r = await call();
		expect(r.status).toBe(400);
	});
});
