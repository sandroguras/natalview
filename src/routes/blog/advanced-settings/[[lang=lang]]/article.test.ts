import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { orbLimit, SYNASTRY_ORBS } from '$lib/astro/aspects';
import { ADVANCED_GUIDE, articleJsonLd, guidePath } from '$lib/content/guides';
import { HREFLANG, LOCALES } from '$lib/i18n/locales';
import { articles } from './article';

describe('Advanced settings article', () => {
	it('uses the Mars and Jupiter limits described in the example', () => {
		expect(orbLimit('mars', 'jupiter', 'square')).toBe(7);
		expect(orbLimit('mars', 'jupiter', 'square', SYNASTRY_ORBS)).toBe(4);
	});
	it.each(LOCALES)('has a complete article, share card and localized metadata in %s', (locale) => {
		const copy = articles[locale];
		for (const value of Object.values(copy)) expect(value.trim().length).toBeGreaterThan(0);
		expect(copy.cardTitle.length).toBeLessThanOrEqual(60);
		expect(copy.description.length).toBeLessThanOrEqual(160);
		expect(copy.auto).toContain('7°');
		expect(copy.auto).toContain('4°');
		expect(copy.limits).toContain('15°');
		expect(copy.shown).not.toBe(copy.hidden);
		const path = guidePath(ADVANCED_GUIDE, locale);
		const image = '/brand/og/advanced-settings-' + locale + '.jpg';
		expect(existsSync('static' + image)).toBe(true);
		const guide = { ...ADVANCED_GUIDE, heading: copy.heading, description: copy.description, path, image };
		expect(JSON.parse(articleJsonLd(guide, { name: 'Test', url: 'https://s.test' }, locale))).toMatchObject({
			inLanguage: HREFLANG[locale],
			headline: copy.heading,
			datePublished: guide.published,
			mainEntityOfPage: 'https://s.test' + path,
			image: 'https://s.test' + image
		});
	});
});
