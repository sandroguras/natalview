import { describe, expect, it } from 'vitest';
import { SITE_PAGES } from '$lib/i18n/locales';
import { isInPage, otherPills, PILL_PAGE, PILLS } from './pills';

describe('otherPills', () => {
	it('links every page to the three other tools, never to itself', () => {
		expect(otherPills('home')).toEqual(['pair', 'vedic', 'map']);
		expect(otherPills('compatibility')).toEqual(['single', 'vedic', 'map']);
		expect(otherPills('vedic')).toEqual(['single', 'pair', 'map']);
		expect(otherPills('astrocartography')).toEqual(['single', 'pair', 'vedic']);
	});
	it('covers every page of the site', () => {
		expect(PILLS.map((key) => PILL_PAGE[key]).sort()).toEqual([...SITE_PAGES].sort());
	});
});

describe('isInPage', () => {
	it('is only for Natal and Match while the home page is open', () => {
		expect(isInPage('home', 'pair')).toBe(true);
		expect(isInPage('compatibility', 'single')).toBe(true);
		expect(isInPage('home', 'vedic')).toBe(false);
		expect(isInPage('vedic', 'single')).toBe(false);
		expect(isInPage('astrocartography', 'pair')).toBe(false);
	});
});
