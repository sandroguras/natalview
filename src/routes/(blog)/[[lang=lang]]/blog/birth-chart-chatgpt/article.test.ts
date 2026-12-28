import { existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { LOCALES, localePath } from '$lib/i18n/locales';
import { aiGuide, copies } from './article';

describe('Birth chart guide', () => {
	it.each(LOCALES)('publishes the complete guide and localized card in %s', (locale) => {
		const guide = aiGuide(locale);
		const copy = copies[locale];
		expect(guide.path).toBe(localePath(locale) + 'blog/birth-chart-chatgpt/');
		expect(guide.title).toMatch(/^.+ \| NatalView$/);
		expect(guide.title.length).toBeLessThanOrEqual(60);
		expect(guide.description.length).toBeLessThanOrEqual(160);
		expect(guide.social.length).toBeLessThanOrEqual(125);
		expect(guide.heading.length).toBeLessThanOrEqual(60);
		expect(guide.image).toBe('/brand/og/birth-chart-chatgpt-' + locale + '.jpg');
		expect(existsSync('static' + guide.image)).toBe(true);
		for (const [key, value] of Object.entries(copy)) {
			expect(value.trim(), key).not.toBe('');
			const tokens = (s: string) => s.match(/\{\w+\}|\[\w+\||\*\*/g)?.sort();
			expect(tokens(value), key).toEqual(tokens(copies.en[key as keyof typeof copy]));
		}
		if (locale !== 'en') {
			expect(copy.heading).not.toBe(copies.en.heading);
			expect(copy.social).not.toBe(copies.en.social);
			expect(copy.lede).not.toBe(copies.en.lede);
		}
	});
});
