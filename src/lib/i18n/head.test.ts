import { describe, expect, it } from 'vitest';
import en from './messages/en';
import { headFor, sitePageOf } from './head';

describe('headFor', () => {
	it('gives the page title and description in its language', () => {
		const h = headFor('en', en);
		expect(h.title).toBe(en.head.title);
		expect(h.description).toBe(en.head.description);
	});
	it('links every language version, plus x-default at the root', () => {
		const { alternates } = headFor('ru', en);
		expect(alternates).toHaveLength(14);
		expect(alternates).toContainEqual({ hreflang: 'en', href: 'https://natalview.com/' });
		expect(alternates).toContainEqual({ hreflang: 'ru', href: 'https://natalview.com/ru/' });
		expect(alternates).toContainEqual({ hreflang: 'pt-BR', href: 'https://natalview.com/pt/' });
		expect(alternates).toContainEqual({ hreflang: 'zh-Hans', href: 'https://natalview.com/zh/' });
		expect(alternates).toContainEqual({ hreflang: 'x-default', href: 'https://natalview.com/' });
	});
	it('names the canonical address of the page itself', () => {
		expect(headFor('ja', en).canonical).toBe('https://natalview.com/ja/');
		expect(headFor('en', en).canonical).toBe('https://natalview.com/');
	});
	it('names the site NatalView for link previews, with the page language', () => {
		expect(headFor('en', en).og).toEqual({ siteName: 'NatalView', locale: 'en_US' });
		expect(headFor('pt', en).og.locale).toBe('pt_BR');
	});
	it('keeps the home page as it was when no page is named', () => {
		expect(headFor('en', en)).toEqual(headFor('en', en, 'home'));
		expect(headFor('en', en).canonical).toBe('https://natalview.com/');
	});
});

describe('headFor the Vedic page', () => {
	it('gives the Vedic title and description', () => {
		const h = headFor('ru', en, 'vedic');
		expect(h.title).toBe(en.vedic.head.title);
		expect(h.description).toBe(en.vedic.head.description);
	});
	it('names its own address as canonical, and every language version of it', () => {
		const h = headFor('ru', en, 'vedic');
		expect(h.canonical).toBe('https://natalview.com/ru/vedic/');
		expect(h.alternates).toHaveLength(14);
		for (const a of h.alternates) expect(a.href.endsWith('vedic/'), a.href).toBe(true);
		expect(h.alternates).toContainEqual({ hreflang: 'en', href: 'https://natalview.com/vedic/' });
		expect(h.alternates).toContainEqual({ hreflang: 'x-default', href: 'https://natalview.com/vedic/' });
		expect(headFor('en', en, 'vedic').canonical).toBe('https://natalview.com/vedic/');
		expect(headFor('en', en, 'big-three').canonical).toBe('https://natalview.com/big-three/');
		expect(headFor('en', en, 'big-three').title).toBe(en.bigThree.head.title);
	});
});

describe('headFor the compatibility page', () => {
	it('gives the compatibility title and description, its own address and every language version', () => {
		const h = headFor('ru', en, 'compatibility');
		expect(h.title).toBe(en.pair.head.title);
		expect(h.description).toBe(en.pair.head.description);
		expect(h.canonical).toBe('https://natalview.com/ru/compatibility/');
		expect(h.alternates).toContainEqual({ hreflang: 'x-default', href: 'https://natalview.com/compatibility/' });
		expect(h.alternates).toContainEqual({ hreflang: 'zh-Hans', href: 'https://natalview.com/zh/compatibility/' });
	});
});

describe('sitePageOf', () => {
	it('names the page of each route', () => {
		expect(sitePageOf('/[[lang=lang]]')).toBe('home');
		expect(sitePageOf('/[[lang=lang]]/compatibility')).toBe('compatibility');
		expect(sitePageOf('/[[lang=lang]]/vedic')).toBe('vedic');
		expect(sitePageOf('/[[lang=lang]]/big-three')).toBe('big-three');
		expect(sitePageOf(null)).toBe('home');
	});
});
