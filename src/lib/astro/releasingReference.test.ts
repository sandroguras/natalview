import { beforeAll, expect, it } from 'vitest';
import { buildChart } from './chart';
import { initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';
import { releasingAt } from './releasing';
import { DEFAULT_SETTINGS } from './types';

beforeAll(async () => {
	await initEphemeris();
});

// Synthetic charts reproducing the sign sequences in the Capricorn and Virgo examples
// in https://www.astro.com/astrology/tma_article190314_e.htm without using personal data.
const chartAt = (hour: number) =>
	buildChart({ jdUT: julianDayUT(2000, 1, 1, hour), lat: 51.5, lon: 0, timeKnown: true, settings: DEFAULT_SETTINGS });

it('starts a Capricorn period with 27, 30 and 12 months in the first three signs', () => {
	const c = chartAt(3);
	const start = c.input.jdUT;
	const rows = releasingAt(c, start, 'fortune', 360);
	expect(rows[0].periods[0]).toMatchObject({ sign: 9, start, end: start + 27 * 360 });
	expect(rows[1].periods.slice(0, 3).map((p) => [p.sign, p.start - start, p.end - start])).toEqual([
		[9, 0, 810],
		[10, 810, 1710],
		[11, 1710, 2070]
	]);
});

it('jumps to Pisces after the first Virgo subperiod cycle, restarting the lower levels at that minute', () => {
	const c = chartAt(16);
	const jump = c.input.jdUT + 211 * 30;
	const at = (jd: number) => releasingAt(c, jd, 'fortune', 360).map((row) => row.periods[row.active]);
	expect(at(jump - 1 / 1440)[1].sign).toBe(4);
	const rows = at(jump);
	expect(rows[0].sign).toBe(5);
	expect(rows[1]).toMatchObject({ sign: 11, start: jump, end: jump + 360, bond: true });
	expect(rows.slice(2).map((p) => [p.sign, p.start])).toEqual([
		[11, jump],
		[11, jump]
	]);
});
