import { describe, expect, it, vi } from 'vitest';
import { LOCALES, pickLocale } from './locales';
import { REDIRECT_SCRIPT, redirectTarget } from './redirect';

describe('redirectTarget', () => {
	it('sends the root to the browser language and keeps the chart after #', () => {
		expect(redirectTarget('/', '#1990-03-10_0915_kyiv-703448', ['ru'], null)).toBe('/ru/#1990-03-10_0915_kyiv-703448');
		expect(redirectTarget('/', '', ['ja-JP'], null)).toBe('/ja/');
	});
	it('keeps a query string too', () => {
		expect(redirectTarget('/', '#x', ['de'], null, '?bg=off')).toBe('/de/?bg=off#x');
	});
	it('stays on the root for English, unsupported or Traditional Chinese browsers', () => {
		expect(redirectTarget('/', '', ['en-US'], null)).toBeNull();
		expect(redirectTarget('/', '', ['ko'], null)).toBeNull();
		expect(redirectTarget('/', '', ['zh-TW'], null)).toBeNull();
	});
	it('stays when the visitor chose English, even with a Russian browser', () => {
		expect(redirectTarget('/', '', ['ru'], 'en')).toBeNull();
	});
	it('never redirects from a language page (no loops)', () => {
		expect(redirectTarget('/ru/', '', ['de'], null)).toBeNull();
		expect(redirectTarget('/de/', '#x', ['ru'], 'fr')).toBeNull();
	});
	it('sends the English Vedic page to the Vedic page in the browser language', () => {
		expect(redirectTarget('/vedic/', '#x', ['ru'], null)).toBe('/ru/vedic/#x');
		expect(redirectTarget('/big-three/', '', ['ru'], null)).toBe('/ru/big-three/');
		expect(redirectTarget('/compatibility/', '#a~b', ['ru'], null)).toBe('/ru/compatibility/#a~b');
		expect(redirectTarget('/ru/compatibility/', '', ['de'], null)).toBeNull();
		expect(redirectTarget('/vedic/', '', ['de'], null, '?bg=off')).toBe('/de/vedic/?bg=off');
		expect(redirectTarget('/vedic/', '', ['en-US'], null)).toBeNull();
	});
	it('never redirects from a language Vedic page or any other address', () => {
		expect(redirectTarget('/ru/vedic/', '#x', ['de'], null)).toBeNull();
		expect(redirectTarget('/other/', '#x', ['ru'], null)).toBeNull();
	});
});

describe('REDIRECT_SCRIPT', () => {
	/** Runs the inline script with a stubbed browser and returns where it sent the page, if anywhere. */
	function run(pathname: string, hash: string, languages: string[], stored: string | null, search = '') {
		const replace = vi.fn();
		const env = {
			location: { pathname, hash, search, replace },
			navigator: { languages, language: languages[0] },
			localStorage: { getItem: () => stored }
		};
		new Function('location', 'navigator', 'localStorage', REDIRECT_SCRIPT)(env.location, env.navigator, env.localStorage);
		return replace.mock.calls[0]?.[0] ?? null;
	}

	it('does exactly what redirectTarget does', () => {
		const browsers = [['ru'], ['de-AT'], ['pt-PT'], ['zh-TW', 'zh'], ['zh-CN'], ['ko', 'sv'], ['en-GB', 'fr'], [], ['ko', 'uk-UA']];
		const stored = [null, 'en', 'ja', 'xx'];
		for (const b of browsers) for (const s of stored) for (const p of ['/', '/ru/', '/vedic/', '/ru/vedic/', '/compatibility/', '/ru/compatibility/', '/other/']) {
			expect(run(p, '#c', b, s, '?q'), `${p} ${b} ${s}`).toBe(redirectTarget(p, '#c', b, s, '?q'));
		}
	});
	it('knows every locale the site has', () => {
		for (const l of LOCALES) expect(REDIRECT_SCRIPT).toContain(`'${l}'`);
		expect(pickLocale(['uk'], null)).toBe('uk');
	});
	it('survives a browser where storage throws', () => {
		const replace = vi.fn();
		const storage = { getItem: () => { throw new Error('blocked'); } };
		new Function('location', 'navigator', 'localStorage', REDIRECT_SCRIPT)({ pathname: '/', hash: '', search: '', replace }, { languages: ['ru'] }, storage);
		expect(replace).toHaveBeenCalledWith('/ru/');
	});
});
