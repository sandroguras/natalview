import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildChart } from './chart';
import { SKY_FROM, SKY_UNTIL } from './electionMinutes';
import type * as Ephemeris from './ephemeris';
import { initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';
import { createTunnelTracks } from './tunnelTracks';
import { DEFAULT_SETTINGS, type Chart, type Zodiac } from './types';

/** Counts the calculations and can replace the longitudes with invented ones. */
const sky = vi.hoisted(() => ({
	calls: 0,
	fake: null as ((jd: number, body: string) => number) | null
}));

vi.mock('./ephemeris', async (importOriginal) => {
	const original = await importOriginal<typeof Ephemeris>();
	return {
		...original,
		bodyPosition: (...args: Parameters<typeof original.bodyPosition>) => {
			sky.calls++;
			const real = original.bodyPosition(...args);
			return sky.fake ? { ...real, lon: sky.fake(args[0], args[1]) } : real;
		}
	};
});

// Invented places and dates, not anyone's birth data.
const FROM = julianDayUT(2031, 3, 10, 7.3);
const PLANETS = 10;
const ORDER = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const ZODIACS: Zodiac[] = ['tropical', 'sidereal-lahiri'];

function chartAt(jdUT = FROM, zodiac: Zodiac = 'tropical'): Chart {
	return buildChart({ jdUT, lat: 48, lon: 20, timeKnown: false, settings: { ...DEFAULT_SETTINGS, zodiac } });
}

function countCalls(run: () => void): number {
	const before = sky.calls;
	run();
	return sky.calls - before;
}

beforeAll(async () => {
	await initEphemeris();
});
beforeEach(() => {
	sky.fake = null;
});

describe('samples', () => {
	it.each([30, 90, 365])('run from the moment to exactly %s days later, at most a day apart', (days) => {
		const samples = createTunnelTracks(chartAt())(FROM, days);
		expect(samples).toHaveLength(days + 2);
		expect(samples[0].jd).toBe(FROM);
		expect(samples.at(-1)?.jd).toBe(FROM + days);
		expect(samples.slice(1, -1).every(({ jd }) => Number.isInteger(jd))).toBe(true);
		for (let i = 1; i < samples.length; i++) {
			const gap = samples[i].jd - samples[i - 1].jd;
			expect(gap).toBeGreaterThan(0);
			expect(gap).toBeLessThanOrEqual(1);
		}
		for (const { longitudes } of samples) {
			expect(longitudes).toHaveLength(PLANETS);
			expect(longitudes.every((lon) => lon >= 0 && lon < 360)).toBe(true);
		}
	});

	it('do not repeat a moment that is itself a whole Julian day', () => {
		const noon = Math.ceil(FROM);
		const samples = createTunnelTracks(chartAt())(noon, 30);
		expect(samples.map(({ jd }) => jd)).toEqual(Array.from({ length: 31 }, (_, i) => noon + i));
	});

	it.each(ZODIACS)('equal the planets of a chart cast for the same time (%s)', (zodiac) => {
		const samples = createTunnelTracks(chartAt(FROM, zodiac))(FROM, 30);
		for (const { jd, longitudes } of [samples[0], samples[12], samples[31]]) {
			const planets = chartAt(jd, zodiac).points.slice(0, PLANETS);
			expect(planets.map(({ id }) => id)).toEqual(ORDER);
			planets.forEach(({ lon }, i) => expect(longitudes[i]).toBeCloseTo(lon, 9));
		}
	});

	it('follow the ayanamsa of the chart', () => {
		const tropical = createTunnelTracks(chartAt(FROM, 'tropical'))(FROM, 30);
		const sidereal = createTunnelTracks(chartAt(FROM, 'sidereal-lahiri'))(FROM, 30);
		const shift = (tropical[5].longitudes[0] - sidereal[5].longitudes[0] + 360) % 360;
		expect(shift).toBeGreaterThan(24);
		expect(shift).toBeLessThan(25);
	});
});

describe('the edges of the ephemeris', () => {
	it('cut a view short before the upper bound', () => {
		const tracks = createTunnelTracks(chartAt());
		const moment = SKY_UNTIL - 10.25;
		const samples = tracks(moment, 30);
		expect(samples[0].jd).toBe(moment);
		expect(samples.at(-1)?.jd).toBe(SKY_UNTIL - 0.5);
		expect(samples).toHaveLength(11);
		// An end exactly on the bound is left out too.
		expect(tracks(SKY_UNTIL - 30, 30).at(-1)?.jd).toBe(SKY_UNTIL - 0.5);
	});

	it('leave a view that starts outside them empty, without calculating', () => {
		const tracks = createTunnelTracks(chartAt());
		const calls = countCalls(() => {
			expect(tracks(SKY_UNTIL, 30)).toEqual([]);
			expect(tracks(SKY_FROM - 0.01, 30)).toEqual([]);
		});
		expect(calls).toBe(0);
		expect(tracks(SKY_FROM, 30)[0].jd).toBe(SKY_FROM);
	});
});

describe('invalid data', () => {
	it('is refused in the request', () => {
		const tracks = createTunnelTracks(chartAt());
		expect(() => tracks(NaN, 30)).toThrow(TypeError);
		expect(() => tracks(FROM, Infinity)).toThrow(TypeError);
		for (const days of [0, -30, 367]) expect(() => tracks(FROM, days)).toThrow(RangeError);
	});

	it('from the ephemeris is refused and not kept', () => {
		const tracks = createTunnelTracks(chartAt());
		const broken = Math.ceil(FROM) + 3;
		sky.fake = (jd, body) => (jd === broken && body === 'pluto' ? NaN : 100);
		expect(() => tracks(FROM, 30)).toThrow('pluto');
		sky.fake = () => 100;
		expect(tracks(FROM, 30).every(({ longitudes }) => longitudes.every((lon) => lon === 100))).toBe(true);
	});
});

describe('the cost of a view', () => {
	it('is two samples for a small step, and one more for each new day', () => {
		const tracks = createTunnelTracks(chartAt());
		expect(countCalls(() => tracks(FROM, 365))).toBe(367 * PLANETS);
		expect(countCalls(() => tracks(FROM + 1 / 1440, 365))).toBe(2 * PLANETS);
		for (let day = 1; day <= 30; day++) {
			expect(countCalls(() => tracks(FROM + day, 365))).toBe(3 * PLANETS);
		}
		expect(countCalls(() => tracks(FROM + 30, 90))).toBe(2 * PLANETS);
	});

	it('comes back once a long journey has pushed a view out of the cache, with the same result', () => {
		const tracks = createTunnelTracks(chartAt());
		const first = tracks(FROM, 90);
		for (let year = 1; year <= 3; year++) tracks(FROM + year * 365, 365);
		let again: typeof first = [];
		expect(countCalls(() => (again = tracks(FROM, 90)))).toBe(92 * PLANETS);
		expect(again).toEqual(first);
	});

	it('is not shared between charts, and shared samples cannot be changed', () => {
		const chart = chartAt();
		const samples = createTunnelTracks(chart)(FROM, 30);
		expect(countCalls(() => createTunnelTracks(chart)(FROM, 30))).toBe(32 * PLANETS);
		expect(Object.isFrozen(samples[1])).toBe(true);
		expect(Object.isFrozen(samples[1].longitudes)).toBe(true);
	});
});
