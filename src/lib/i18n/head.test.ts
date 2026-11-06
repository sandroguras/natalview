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
		expect(alternates).toContainEqual({ hreflang: 'en', href: 'https://project-webway.vercel.app/' });
		expect(alternates).toContainEqual({ hreflang: 'ru', href: 'https://project-webway.vercel.app/ru/' });
		expect(alternates).toContainEqual({ hreflang: 'pt-BR', href: 'https://project-webway.vercel.app/pt/' });
		expect(alternates).toContainEqual({ hreflang: 'zh-Hans', href: 'https://project-webway.vercel.app/zh/' });
		expect(alternates).toContainEqual({ hreflang: 'x-default', href: 'https://project-webway.vercel.app/' });
	});
	it('names the canonical address of the page itself', () => {
		expect(headFor('ja', en).canonical).toBe('https://project-webway.vercel.app/ja/');
		expect(headFor('en', en).canonical).toBe('https://project-webway.vercel.app/');
	});
});
