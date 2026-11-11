import { describe, expect, it } from 'vitest';
import { buildDasha, currentPeriod, DASHA_ORDER, DASHA_YEAR_DAYS, DASHA_YEARS, roundedLeft } from './dasha';
import { NAKSHATRA_SPAN } from './nakshatra';

const J = 2451545.25;

describe('DASHA_YEARS', () => {
	it('sums to 120', () => {
		expect(Object.values(DASHA_YEARS).reduce((a, b) => a + b, 0)).toBe(120);
	});
});

describe('buildDasha', () => {
	const mahas = buildDasha(214.85, J);

	it('starts with the lord of the Moon nakshatra, partly spent at birth', () => {
		expect(mahas).toHaveLength(9);
		expect(mahas[0].lord).toBe('saturn');
		// 214.85 / NAKSHATRA_SPAN = 16.11375, so 0.11375 is crossed (the rounded 0.114 would be 1.7 days off).
		expect(Math.abs(J - mahas[0].startJd - 0.11375 * 19 * DASHA_YEAR_DAYS)).toBeLessThan(1);
		expect(Math.abs(J - mahas[0].startJd - 0.114 * 19 * DASHA_YEAR_DAYS)).toBeLessThan(2);
	});
	it('follows the dasha order cyclically', () => {
		const start = DASHA_ORDER.indexOf('saturn');
		mahas.forEach((m, i) => expect(m.lord).toBe(DASHA_ORDER[(start + i) % 9]));
	});
	it('spans 120 years in total', () => {
		expect(Math.abs(mahas[8].endJd - mahas[0].startJd - 120 * DASHA_YEAR_DAYS)).toBeLessThan(1e-6);
	});
	it('splits every maha into nine joined antardashas starting with its own lord', () => {
		for (const m of mahas) {
			expect(m.antar).toHaveLength(9);
			expect(m.antar[0].lord).toBe(m.lord);
			expect(m.antar[0].startJd).toBeCloseTo(m.startJd, 6);
			expect(Math.abs(m.antar[8].endJd - m.endJd)).toBeLessThan(1e-6);
			for (let i = 0; i < 8; i++) expect(m.antar[i].endJd).toBeCloseTo(m.antar[i + 1].startJd, 6);
		}
	});
	it('starts at birth when the Moon is on a nakshatra border', () => {
		const first = buildDasha(NAKSHATRA_SPAN * 16, J)[0];
		expect(first.lord).toBe('saturn');
		expect(first.startJd).toBeCloseTo(J, 6);
	});
});

describe('currentPeriod', () => {
	const mahas = buildDasha(214.85, J);
	it('is null before the start and at or after the end', () => {
		expect(currentPeriod(mahas, mahas[0].startJd - 1)).toBeNull();
		expect(currentPeriod(mahas, mahas[8].endJd)).toBeNull();
	});
	it('finds the pair inside the third maha second antar', () => {
		const maha = mahas[2];
		const antar = maha.antar[1];
		const hit = currentPeriod(mahas, (antar.startJd + antar.endJd) / 2);
		expect(hit?.maha).toBe(maha);
		expect(hit?.antar).toBe(antar);
	});
});

describe('roundedLeft', () => {
	const now = J;
	it('floors whole years', () => {
		expect(roundedLeft(now + 5.9 * DASHA_YEAR_DAYS, now).years).toBe(5);
	});
	it('gives zero for under a month', () => {
		expect(roundedLeft(now + 20, now)).toEqual({ years: 0, months: 0 });
	});
	it('counts months', () => {
		expect(roundedLeft(now + 100, now).months).toBe(3);
	});
	it('counts all the months left, not only those after the whole years', () => {
		expect(roundedLeft(now + 500, now)).toEqual({ years: 1, months: 16 });
	});
	it('is never negative', () => {
		expect(roundedLeft(now - 10, now)).toEqual({ years: 0, months: 0 });
	});
});
