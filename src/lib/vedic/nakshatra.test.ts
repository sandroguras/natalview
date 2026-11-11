import { describe, expect, it } from 'vitest';
import { nakshatraLord, nakshatraOf, navamsaSign, PADA_SPAN, signOf } from './nakshatra';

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

describe('the 108 pada borders', () => {
	it('puts a longitude on a border, however it was computed, in the part that starts there', () => {
		for (let k = 0; k < 108; k++) {
			for (const lon of [k * PADA_SPAN, (k * 360) / 108, k * (10 / 3)]) {
				expect(nakshatraOf(lon), `${k} ${lon}`).toMatchObject({ index: Math.floor(k / 4), pada: (k % 4) + 1 });
				expect(navamsaSign(lon), `${k} ${lon}`).toBe(k % 12);
			}
		}
	});

	it('puts a longitude just below a border in the part before it', () => {
		for (let k = 0; k < 108; k++) {
			const before = (k + 107) % 108;
			const lon = (k * PADA_SPAN - 1e-7 + 360) % 360;
			expect(nakshatraOf(lon), `${k}`).toMatchObject({ index: Math.floor(before / 4), pada: (before % 4) + 1 });
		}
	});
});

describe('signOf', () => {
	it('starts a sign on its border, a hair below included', () => {
		expect(signOf(30)).toBe(1);
		expect(signOf(30 - 1e-12)).toBe(1);
		expect(signOf(29.9)).toBe(0);
	});

	it('wraps the end of Pisces to Aries', () => {
		expect(signOf(359.9999999999)).toBe(0);
		expect(signOf(360)).toBe(0);
		expect(signOf(359.9)).toBe(11);
	});

	it('agrees with the nakshatra and the navamsa on every sign border', () => {
		for (let s = 0; s < 12; s++) {
			for (const lon of [s * 30, s * 30 - 1e-12, (s * 360) / 12]) {
				const x = (lon + 360) % 360;
				const pada = Math.round((s * 30) / PADA_SPAN);
				expect(signOf(x), `${s} ${x}`).toBe(s);
				expect(nakshatraOf(x), `${s} ${x}`).toMatchObject({ index: Math.floor(pada / 4), pada: (pada % 4) + 1 });
				expect(navamsaSign(x), `${s} ${x}`).toBe(pada % 12);
			}
		}
	});
});
