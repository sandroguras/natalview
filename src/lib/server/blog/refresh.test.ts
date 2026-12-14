import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { refreshPages, refreshToken } from './refresh';

const SITE = { origin: 'https://s.test', key: 'blog-key' };
const answers = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const page = (status: number, cache = 'REVALIDATED') =>
	new Response('x', { status, headers: { 'x-vercel-cache': cache } });

beforeEach(() => {
	vi.stubGlobal('fetch', answers.mockReset());
	vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('refreshPages', () => {
	it('asks for the article, the list and the sitemap with the token, never with the key', async () => {
		answers.mockImplementation(async () => page(200));
		expect(await refreshPages('moon-signs', true, SITE)).toBe(true);
		expect(answers.mock.calls.map(([url]) => url.slice(SITE.origin.length))).toEqual([
			'/blog/moon-signs/',
			'/blog/moon-signs/__data.json',
			'/blog/',
			'/blog/__data.json',
			'/sitemap.xml'
		]);
		expect(answers.mock.calls[0][1].headers).toEqual({ 'x-prerender-revalidate': refreshToken('blog-key') });
		expect(JSON.stringify(answers.mock.calls)).not.toContain('blog-key');
	});
	it('expects an article that was taken down to be gone', async () => {
		// As SvelteKit answers: the data of a missing page is a 200 with the 404 inside.
		answers.mockImplementation(async (url) => page(url.endsWith('/moon-signs/') ? 404 : 200));
		expect(await refreshPages('moon-signs', false, SITE)).toBe(true);
		expect(await refreshPages('moon-signs', true, SITE)).toBe(false);
	});
	it('takes an old copy, an error and no answer for a failure', async () => {
		answers.mockImplementation(async () => page(200, 'HIT'));
		expect(await refreshPages('moon-signs', true, SITE)).toBe(false);
		answers.mockImplementation(async (url) => page(url.endsWith('.xml') ? 503 : 200));
		expect(await refreshPages('moon-signs', true, SITE)).toBe(false);
		answers.mockRejectedValue(new Error('no network'));
		expect(await refreshPages('moon-signs', true, SITE)).toBe(false);
	});
	it('has no token without a key', () => {
		expect(refreshToken('')).toBeUndefined();
		expect(refreshToken('a')).toMatch(/^[0-9a-f]{64}$/);
	});
});
