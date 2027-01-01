import { beforeAll, expect, it, vi } from 'vitest';
import { buildChart } from './chart';
import { initEphemeris } from './ephemeris';
import { findReturns } from './returns';
import { DEFAULT_SETTINGS } from './types';

// Keep the original Swiss timestamp fixtures on the actual fallback path.
// The companion test exercises the primary engine with the same two-second limit.
vi.mock('./sizuste', () => ({
	loadNatal: async () => {
		throw new Error('Sizuste unavailable');
	}
}));

beforeAll(async () => {
	await initEphemeris();
});

// Synthetic J2000 noon chart. Independent daily scan of Swiss calc_ut (flags 258 and
// 65794, Lahiri) and 25 bisections per crossing, truncated to UTC seconds.
const sequences = [
	['tropical', ['2028-07-21T08:08:03Z', '2028-09-24T18:23:06Z', '2029-04-01T21:20:28Z']],
	['sidereal-lahiri', ['2028-07-29T18:48:26Z', '2028-09-16T04:13:30Z', '2029-04-05T08:58:04Z']]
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
