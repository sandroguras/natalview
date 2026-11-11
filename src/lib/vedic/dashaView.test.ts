import { describe, expect, it } from 'vitest';
import { julianDayUT } from '$lib/astro/julian';
import { buildDasha } from './dasha';
import { dashaView, jdNow, jdToDate, monthYear, monthYearWithin } from './dashaView';

// An invented birth on 1992-06-03 with the Moon at 100 degrees.
const birthJd = julianDayUT(1992, 6, 3, 14.5);
const mahas = buildDasha(100, birthJd);

describe('jdNow and jdToDate', () => {
	it('round-trip a moment within a second', () => {
		const d = new Date('2026-03-05T10:20:30Z');
		expect(Math.abs(jdToDate(jdNow(d)).getTime() - d.getTime())).toBeLessThan(1000);
	});
});

describe('monthYear', () => {
	it('gives a short month and a year, without a day', () => {
		const text = monthYear(julianDayUT(2027, 2, 14, 12), 'en-GB');
		expect(text).toBe('Feb 2027');
		expect(text).not.toMatch(/14/);
	});
});

describe('dashaView', () => {
	it('finds the running period and marks exactly one row', () => {
		const v = dashaView(mahas, birthJd, julianDayUT(2026, 11, 11, 12), 1992);
		expect(v.now).not.toBeNull();
		expect(v.rows).toHaveLength(9);
		expect(v.rows.filter((r) => r.current)).toHaveLength(1);
		expect(v.rows.find((r) => r.current)!.maha).toBe(v.now!.maha);
	});

	it('has no current period before birth', () => {
		const v = dashaView(mahas, birthJd, birthJd - 1, 1992);
		expect(v.now).toBeNull();
		expect(v.rows.some((r) => r.current)).toBe(false);
	});

	it('has no current period after the 120 years', () => {
		const v = dashaView(mahas, birthJd, birthJd + 125 * 365.25, 1992);
		expect(v.now).toBeNull();
		expect(v.rows.some((r) => r.current)).toBe(false);
	});

	it('shows the birth year for the first period, which began before birth', () => {
		const v = dashaView(mahas, birthJd, birthJd, 1992);
		expect(mahas[0].startJd).toBeLessThan(birthJd);
		expect(v.rows[0].startYear).toBe(1992);
		expect(v.rows[1].startYear).toBe(jdToDate(mahas[1].startJd).getUTCFullYear());
	});

	it('takes the birth year as given, so a local New Year birth is not shifted by UTC', () => {
		// 00:30 on 1 January 1992 local time in UTC+3 is 21:30 UTC on 31 December 1991.
		const jd = julianDayUT(1991, 12, 31, 21.5);
		const v = dashaView(buildDasha(100, jd), jd, jd, 1992);
		expect(v.rows[0].startYear).toBe(1992);
	});
});

describe('monthYearWithin', () => {
	const jd = julianDayUT(2030, 10, 17, 12);
	const cases: [string, string][] = [
		['en-GB', 'October 2030'],
		['ru', 'октября 2030'],
		['uk', 'жовтня 2030'],
		['pl', 'października 2030'],
		['de', 'Oktober 2030'],
		['es', 'octubre de 2030'],
		['ja', '2030年10月'],
		['zh-CN', '2030年10月']
	];
	for (const [intl, text] of cases) {
		it(`says ${intl} with the month and year only`, () => {
			const out = monthYearWithin(jd, intl);
			expect(out).toContain(text);
			expect(out).not.toMatch(/17/);
			expect(out).not.toContain('日');
		});
	}
});
