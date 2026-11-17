// The browser's side of the monthly plan: each answer of the billing routes becomes one outcome the page can act on.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readPlan, postCheckout, postPortal, syncPlan, termsPath } from './plan';

const reply = (status: number, body: unknown = {}) => ({ status, ok: status >= 200 && status < 300, json: async () => body });
const stub = (r: unknown) => vi.stubGlobal('fetch', vi.fn(async () => r));
const fails = () => vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('offline'))));

afterEach(() => vi.unstubAllGlobals());

describe('postCheckout', () => {
	it('sends where to come back to and the language', async () => {
		stub(reply(200, { url: 'https://pay.test/x' }));
		await postCheckout('/vedic/#abc', 'ru');
		const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
		expect(url).toBe('/api/billing/checkout');
		expect(init.method).toBe('POST');
		expect(JSON.parse(init.body)).toEqual({ returnTo: '/vedic/#abc', locale: 'ru' });
	});
	it('maps every answer to one outcome', async () => {
		stub(reply(200, { url: 'https://pay.test/x' }));
		expect(await postCheckout('/', 'en')).toEqual({ kind: 'url', url: 'https://pay.test/x' });
		stub(reply(409, { error: 'has_plan' }));
		expect(await postCheckout('/', 'en')).toEqual({ kind: 'has_plan' });
		stub(reply(503, { error: 'unavailable' }));
		expect(await postCheckout('/', 'en')).toEqual({ kind: 'unavailable' });
		stub(reply(401, { error: 'sign_in' }));
		expect(await postCheckout('/', 'en')).toEqual({ kind: 'failed' });
		stub(reply(400, { error: 'bad_request' }));
		expect(await postCheckout('/', 'en')).toEqual({ kind: 'failed' });
		stub(reply(200, {}));
		expect(await postCheckout('/', 'en')).toEqual({ kind: 'failed' });
	});
	it('a network error is a failure', async () => {
		fails();
		expect(await postCheckout('/', 'en')).toEqual({ kind: 'failed' });
	});
});

describe('postPortal', () => {
	it('maps the answers', async () => {
		stub(reply(200, { url: 'https://portal.test/p' }));
		expect(await postPortal('/', 'en')).toEqual({ kind: 'url', url: 'https://portal.test/p' });
		stub(reply(503, { error: 'unavailable' }));
		expect(await postPortal('/', 'en')).toEqual({ kind: 'unavailable' });
		stub(reply(404, { error: 'no_customer' }));
		expect(await postPortal('/', 'en')).toEqual({ kind: 'failed' });
		fails();
		expect(await postPortal('/', 'en')).toEqual({ kind: 'failed' });
	});
});

describe('readPlan and syncPlan', () => {
	it('read the plan, and only a well-formed one', async () => {
		stub(reply(200, { active: true, until: '2026-12-17T00:00:00.000Z', renews: true }));
		expect(await readPlan()).toEqual({ active: true, until: '2026-12-17T00:00:00.000Z', renews: true });
		stub(reply(200, { active: false, until: null, renews: false }));
		expect(await readPlan()).toEqual({ active: false, until: null, renews: false });
		stub(reply(200, { people: [] }));
		expect(await readPlan()).toBeNull();
		stub(reply(401, {}));
		expect(await readPlan()).toBeNull();
		fails();
		expect(await readPlan()).toBeNull();
	});
	it('sync posts and reads the same answer', async () => {
		stub(reply(200, { active: true, until: '2026-12-17T00:00:00.000Z', renews: false }));
		expect((await syncPlan())?.active).toBe(true);
		expect((fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].method).toBe('POST');
		fails();
		expect(await syncPlan()).toBeNull();
	});
});

describe('termsPath', () => {
	it('is language-prefixed only for Russian and Ukrainian', () => {
		expect(termsPath('en')).toBe('/terms/');
		expect(termsPath('ru')).toBe('/ru/terms/');
		expect(termsPath('uk')).toBe('/uk/terms/');
		expect(termsPath('de')).toBe('/terms/');
	});
});

describe('planDate', () => {
	it('is in the visitor language, and empty for no date', async () => {
		const { planDate } = await import('./plan');
		expect(planDate('2026-12-17T12:00:00.000Z', 'en')).toContain('2026');
		expect(planDate('2026-12-17T12:00:00.000Z', 'de')).toMatch(/Dez|\.12\.|17/);
		expect(planDate(null, 'en')).toBe('');
		expect(planDate('nonsense', 'en')).toBe('');
	});
});
