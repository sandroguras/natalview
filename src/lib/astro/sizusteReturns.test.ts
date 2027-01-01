import { beforeAll, expect, it } from 'vitest';
import { buildChart } from './chart';
import { initCharts } from './ephemeris';
import { findReturns } from './returns';
import { DEFAULT_SETTINGS } from './types';

beforeAll(async () => {
	await initCharts({ date: '2000-01-01', place: null });
});

// Independent JPL quantity 31 interpolation at the synthetic J2000 anchor and five
// off-grid epochs per crossing. See scripts/phase9/returns.mjs and saturn.json.
// Exercise both the common and complete loaders with the same two-second budget.
const sequences = [
	['tropical', ['2028-07-21T08:07:55.452Z', '2028-09-24T18:23:21.232Z', '2029-04-01T21:20:25.664Z']],
	['sidereal-lahiri', ['2028-07-29T18:48:25.123Z', '2028-09-16T04:14:00.630Z', '2029-04-05T08:57:51.522Z']]
] as const;
const jd = (utc: string) => Date.parse(utc) / 86400000 + 2440587.5;

for (const [zodiac, dates] of sequences) {
	it('keeps all three Saturn passes across the anchor in ' + zodiac, async () => {
		const chart = buildChart({
			jdUT: 2451545,
			lat: 51.5,
			lon: 0,
			timeKnown: true,
			settings: { ...DEFAULT_SETTINGS, zodiac }
		});
		const passes = await findReturns(chart, 'saturn', jd('2028-09-01T12:00:00Z'), new AbortController().signal);
		const first = passes.filter((p) => p.jd < jd('2030-01-01T00:00:00Z'));
		expect(first.map((p) => p.retrograde)).toEqual([false, true, false]);
		for (const [i, expected] of dates.entries()) {
			expect(Math.abs(first[i].jd - jd(expected)) * 86400).toBeLessThan(2);
		}
	});
}

it('loads extended data when a return search advances beyond 2100', async () => {
	const chart = buildChart({ jdUT: 2451545, lat: 51.5, lon: 0, timeKnown: true, settings: DEFAULT_SETTINGS });
	const anchor = jd('2103-07-01T00:00:00Z');
	const passes = await findReturns(chart, 'sun', anchor, new AbortController().signal);
	expect(passes.some((p) => p.jd < anchor)).toBe(true);
	expect(passes.some((p) => p.jd > anchor)).toBe(true);
});
