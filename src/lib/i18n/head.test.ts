import { describe, expect, it } from 'vitest';
import en from './messages/en';
import { headFor } from './head';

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
});
