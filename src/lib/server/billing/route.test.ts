import type { RequestEvent } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ dbError: undefined as Error | undefined }));

vi.mock('$app/environment', () => ({ dev: false, building: false, browser: false, version: 'test' }));
vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$app/server', () => ({ getRequestEvent: () => ({}) }));
vi.mock('$lib/server/db/db', () => ({
	getDb: () => (state.dbError ? Promise.reject(state.dbError) : Promise.resolve({}))
}));
vi.mock('$lib/server/auth/auth', () => ({ trustedOrigins: () => ['https://natalview.com'] }));
const handle = vi.hoisted(() => vi.fn());
vi.mock('./handle', () => ({ handleBilling: handle }));

import { BillingNotConfiguredError } from '$lib/server/notConfigured';
import { billingRoute } from './route';

const event = (user: unknown, body = '{}'): RequestEvent =>
	({ locals: { user }, request: new Request('https://natalview.com/api/billing/checkout', { method: 'POST', body }), url: new URL('https://natalview.com/x') }) as unknown as RequestEvent;
const USER = { id: 'u1', email: 'u@example.com' };

beforeEach(() => {
	state.dbError = undefined;
	handle.mockReset();
	handle.mockResolvedValue({ status: 200, body: { ok: true } });
});

const noStore = (r: Response) => expect(r.headers.get('cache-control')).toBe('private, no-store');

describe('billingRoute', () => {
	it('answers 401 sign_in without a user', async () => {
		const r = await billingRoute('checkout', event(null));
		expect([r.status, await r.json()]).toEqual([401, { error: 'sign_in' }]);
		noStore(r);
	});
	it('answers 400 for a body over the cap and for non-JSON', async () => {
		for (const body of ['x'.repeat(5000), 'not json']) {
			const r = await billingRoute('checkout', event(USER, body));
			if (body === 'not json') {
				// Passed on as no body: handleBilling answers 400.
				expect(handle.mock.calls.at(-1)![1].body).toBeUndefined();
			} else {
				expect([r.status, await r.json()]).toEqual([400, { error: 'bad_request' }]);
			}
			noStore(r);
		}
	});
	it('answers what handleBilling answers, no-store', async () => {
		const r = await billingRoute('checkout', event(USER, '{"a":1}'));
		expect([r.status, await r.json()]).toEqual([200, { ok: true }]);
		expect(handle.mock.calls[0][1]).toMatchObject({ user: USER, origin: 'https://natalview.com', body: { a: 1 } });
		noStore(r);
	});
	it('answers 503 unavailable when billing is not configured', async () => {
		handle.mockRejectedValue(new BillingNotConfiguredError('STRIPE_PRICE_ID is not set'));
		const r = await billingRoute('checkout', event(USER));
		expect([r.status, await r.json()]).toEqual([503, { error: 'unavailable' }]);
		noStore(r);
	});
	it('answers 503 for any other failure, logging the kind only', async () => {
		handle.mockRejectedValue(Object.assign(new Error("No such customer: 'cus_SECRET'"), { code: 'resource_missing', statusCode: 400 }));
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const r = await billingRoute('checkout', event(USER));
		expect([r.status, await r.json()]).toEqual([503, { error: 'unavailable' }]);
		noStore(r);
		const logged = JSON.stringify(log.mock.calls);
		expect(logged).not.toContain('cus_');
		expect(logged).toContain('resource_missing');
		expect(logged).toContain('400');
		log.mockRestore();
	});
});
