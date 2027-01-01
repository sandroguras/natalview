import { beforeAll, expect, it } from 'vitest';
import { buildChart } from './chart';
import { initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';
import { findPatterns } from './patterns';
import { DEFAULT_SETTINGS, type AspectType } from './types';

beforeAll(async () => {
	await initEphemeris();
});

// Synthetic Swiss Ephemeris fixture with both a grand trine and a Yod.
function sample(disabled: AspectType[] = [], timeKnown = true) {
	return buildChart({
		jdUT: julianDayUT(2000, 11, 18, 12),
		lat: 51.5,
		lon: 0,
		timeKnown,
		settings: { ...DEFAULT_SETTINGS, advanced: { disabled, asteroids: [], orbs: {} } }
	});
}

it('keeps additional angles local to the pattern panel', () => {
	const chart = sample();
	const before = structuredClone(chart.aspects);
	const patterns = findPatterns(chart);
	expect(patterns.some((p) => p.kind === 'yod' && p.bodies.slice().sort().join() === 'jupiter,mercury,venus')).toBe(
		true
	);
	expect(findPatterns(chart, 0).some((p) => p.kind === 'yod')).toBe(false);
	expect(chart.aspects).toEqual(before);
});

it('respects the chart’s disabled aspects with and without a birth time', () => {
	for (const known of [true, false]) {
		const figures = findPatterns(sample([], known));
		expect(
			figures.some((p) => p.kind === 'grandTrine' && p.bodies.slice().sort().join() === 'jupiter,mars,neptune')
		).toBe(true);
		const restricted = findPatterns(sample(['trine', 'sextile'], known));
		expect(restricted.some((p) => p.edges.some((e) => e.angle === 120 || e.angle === 60))).toBe(false);
	}
});
