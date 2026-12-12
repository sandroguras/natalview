import { describe, expect, it } from 'vitest';
import { addressLocale, LOCALES, LOCALE_INFO, pagePath, pickLocale } from './locales';
import { loadMessages } from './index';

describe('pickLocale', () => {
	it('takes the first supported browser language', () => {
		expect(pickLocale(['ru-RU', 'en'], null)).toBe('ru');
		expect(pickLocale(['ko', 'sv', 'uk-UA'], null)).toBe('uk');
	});
	it('maps a regional variant to its main language', () => {
		expect(pickLocale(['de-AT'], null)).toBe('de');
		expect(pickLocale(['es-MX'], null)).toBe('es');
	});
	it('gives Portugal the Brazilian Portuguese we have', () => {
		expect(pickLocale(['pt-PT'], null)).toBe('pt');
	});
	it('does not show Simplified Chinese to Traditional Chinese browsers', () => {
		expect(pickLocale(['zh-TW', 'zh'], null)).toBe('en');
		expect(pickLocale(['zh-Hant-HK'], null)).toBe('en');
		expect(pickLocale(['zh-MO'], null)).toBe('en');
		expect(pickLocale(['zh-CN'], null)).toBe('zh');
		expect(pickLocale(['zh-Hans'], null)).toBe('zh');
		expect(pickLocale(['zh'], null)).toBe('zh');
	});
	it('falls back to English', () => {
		expect(pickLocale(['ko', 'sv'], null)).toBe('en');
		expect(pickLocale([], null)).toBe('en');
	});
	it('prefers the visitor’s own choice and ignores a stored value it does not know', () => {
		expect(pickLocale(['ru'], 'fr')).toBe('fr');
		expect(pickLocale(['ru'], 'xx')).toBe('ru');
	});
});

describe('LOCALE_INFO', () => {
	it('describes every locale', () => {
		expect(LOCALES).toEqual(['en', 'ru', 'uk', 'pl', 'ro', 'it', 'es', 'pt', 'fr', 'de', 'tr', 'zh', 'ja']);
		for (const l of LOCALES) expect(LOCALE_INFO[l].native.length).toBeGreaterThan(0);
		expect(LOCALE_INFO.ja.dateOrder).toBe('ymd');
		expect(LOCALE_INFO.zh.dateOrder).toBe('ymd');
		expect(LOCALE_INFO.ru.dateOrder).toBe('dmy');
		expect(LOCALE_INFO.pt.intl).toBe('pt-BR');
		expect(LOCALE_INFO.zh.intl).toBe('zh-CN');
	});
	it('has a short label for the compact switcher; Ukrainian is UA, not UK (United Kingdom)', () => {
		expect(LOCALES.map((l) => LOCALE_INFO[l].short)).toEqual([
			'EN',
			'RU',
			'UA',
			'PL',
			'RO',
			'IT',
			'ES',
			'PT',
			'FR',
			'DE',
			'TR',
			'中文',
			'日本語'
		]);
	});
});

describe('the paid button', () => {
	it('no longer promises compatibility (owner, 2026-11-07)', async () => {
		const words =
			/compatib|kompatib|kompatyb|zgodno|dopasow|совмест|сумісн|uyum|相性|合盘|配对|Partnerschaft|affinit/i;
		for (const l of LOCALES) {
			const m = await loadMessages(l);
			expect(m.buttons.deep, l).not.toMatch(words);
			expect(JSON.stringify(m.deep), l).not.toMatch(words);
		}
	});
});

describe('pagePath', () => {
	it('puts the home page at the language root', () => {
		expect(pagePath('en', 'home')).toBe('/');
		expect(pagePath('ru', 'home')).toBe('/ru/');
	});
	it('puts the Vedic page in a folder under the language root', () => {
		expect(pagePath('en', 'vedic')).toBe('/vedic/');
		expect(pagePath('ru', 'vedic')).toBe('/ru/vedic/');
	});
});

describe('addressLocale', () => {
	it('uses the lang folder of a page that exists', () => {
		expect(addressLocale('ru', '/[[lang=lang]]/vedic', '/ru/vedic/')).toBe('ru');
		expect(addressLocale(undefined, '/[[lang=lang]]', '/')).toBe('en');
	});
	it('reads the first folder of a missing page, so its 404 page is in that language', () => {
		expect(addressLocale(undefined, null, '/de/typo/')).toBe('de');
		expect(addressLocale(undefined, null, '/ja')).toBe('ja');
		expect(addressLocale(undefined, null, '/typo/')).toBe('en');
		expect(addressLocale(undefined, null, '/')).toBe('en');
	});
	it('never takes the first folder of a page that exists', () => {
		expect(addressLocale(undefined, '/api/reading', '/ru/x')).toBe('en');
	});
});
