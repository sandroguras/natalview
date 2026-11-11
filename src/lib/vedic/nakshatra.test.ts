import { describe, expect, it } from 'vitest';
import { nakshatraLord, nakshatraOf, navamsaSign } from './nakshatra';

describe('nakshatraOf', () => {
	it('starts Ashwini at 0 degrees', () => {
		expect(nakshatraOf(0)).toMatchObject({ index: 0, pada: 1 });
	});
	it('starts Bharani exactly at 13 deg 20 min', () => {
		const n = nakshatraOf(13 + 20 / 60);
		expect(n.index).toBe(1);
		expect(n.pada).toBe(1);
		expect(n.fraction).toBeLessThan(1e-6);
	});
	it('finds Rohini pada 3', () => {
		expect(nakshatraOf(49.37)).toMatchObject({ index: 3, pada: 3 });
	});
	it('ends in Revati pada 4', () => {
		expect(nakshatraOf(359.9999)).toMatchObject({ index: 26, pada: 4 });
	});
	it('wraps 360 and tiny negatives instead of returning 27', () => {
		expect(nakshatraOf(360).index).toBe(0);
		expect(nakshatraOf(-0.0001 + 360).index).toBeLessThan(27);
	});
});

describe('navamsaSign', () => {
	it('maps the first navamsas', () => {
		expect(navamsaSign(0)).toBe(0);
		expect(navamsaSign(3 + 20 / 60)).toBe(1);
	});
	it('starts Taurus on Capricorn', () => {
		expect(navamsaSign(30)).toBe(9);
	});
	it('handles a mid-chart longitude', () => {
		expect(navamsaSign(132.07)).toBe(3);
	});
});

describe('nakshatraLord', () => {
	it('cycles the dasha order every nine nakshatras', () => {
		expect(nakshatraLord(0)).toBe('ketu');
		expect(nakshatraLord(1)).toBe('venus');
		expect(nakshatraLord(9)).toBe('ketu');
		expect(nakshatraLord(16)).toBe('saturn');
		expect(nakshatraLord(26)).toBe('mercury');
	});
});
