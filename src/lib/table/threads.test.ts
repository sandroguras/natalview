import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { TRANSIT_TEST_BIRTH_JD, transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { MINUTE, SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import type * as Ephemeris from '$lib/astro/ephemeris';
import { bodyPosition, initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { TRANSIT_BODIES } from '$lib/astro/transits';
import type { Zodiac } from '$lib/astro/types';
import { createThreads, projectThread, type ThreadYears } from './threads';

/** Counts the calculations and can replace the longitudes with invented ones. */
const sky = vi.hoisted(() => ({
	calls: 0,
	fake: null as ((jd: number, body: string) => number) | null
}));

vi.mock('$lib/astro/ephemeris', async (importOriginal) => {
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

const BIRTH = TRANSIT_TEST_BIRTH_JD;
const LAST = BIRTH + 100 * 365.25;
const MOMENT = julianDayUT(2044, 3, 10, 7.3);
const PLANETS = TRANSIT_BODIES.length;
const VIEWS: [ThreadYears, number][] = [
	[10, 7],
	[30, 7],
	[100, 28]
];
const ZODIACS: Zodiac[] = ['tropical', 'sidereal-lahiri'];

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

describe('the view', () => {
	it.each([10, 30] as const)('is %s years long with the moment in the middle', (years) => {
		const { start, end } = createThreads(transitTestChart())(MOMENT, years, BIRTH, LAST);
		expect(end - start).toBeCloseTo(years * 365.25, 6);
		expect((start + end) / 2).toBeCloseTo(MOMENT, 6);
	});

	it('slides to stay within the limits, at its full length', () => {
		const threads = createThreads(transitTestChart());
		const early = threads(BIRTH + 100, 10, BIRTH, LAST);
		expect(early.start).toBe(BIRTH);
		expect(early.end).toBeCloseTo(BIRTH + 3652.5, 6);
		const late = threads(LAST - 100, 10, BIRTH, LAST);
		expect(late.start).toBeCloseTo(LAST - 3652.5, 6);
		expect(late.end).toBeCloseTo(LAST, 6);
	});

	it('covers all of the limits when they are shorter', () => {
		const { start, end } = createThreads(transitTestChart())(BIRTH + 50, 30, BIRTH, BIRTH + 1000);
		expect([start, end]).toEqual([BIRTH, BIRTH + 1000]);
	});

	it('stays within the ephemeris', () => {
		const threads = createThreads(transitTestChart());
		expect(threads(SKY_FROM, 10, SKY_FROM - 5000, LAST).start).toBe(SKY_FROM);
		const late = threads(SKY_UNTIL - 10, 10, BIRTH, SKY_UNTIL + 5000);
		expect(late.end).toBeCloseTo(SKY_UNTIL - MINUTE, 6);
		expect(late.end).toBeLessThan(SKY_UNTIL);
		expect(late.tracks).toHaveLength(PLANETS);
	});

	it('is empty, without calculating, when there is nothing to show', () => {
		const threads = createThreads(transitTestChart());
		const calls = countCalls(() => {
			for (const [moment, first, last] of [
				[MOMENT, LAST, BIRTH],
				[MOMENT, BIRTH, BIRTH],
				[MOMENT, SKY_UNTIL, SKY_UNTIL + 1000],
				[SKY_FROM - 1, SKY_FROM - 1000, LAST],
				[SKY_UNTIL, BIRTH, SKY_UNTIL + 1000]
			]) {
				expect(threads(moment, 10, first, last)).toEqual({ start: moment, end: moment, tracks: [] });
			}
		});
		expect(calls).toBe(0);
	});

	it('refuses moments that are not finite', () => {
		const threads = createThreads(transitTestChart());
		expect(() => threads(NaN, 10, BIRTH, LAST)).toThrow(TypeError);
		expect(() => threads(MOMENT, 10, -Infinity, LAST)).toThrow(TypeError);
		expect(() => threads(MOMENT, 10, BIRTH, Infinity)).toThrow(TypeError);
	});
});

describe('the tracks', () => {
	it.each(VIEWS)('of %s years have both ends and a fixed grid of %s days', (years, step) => {
		const { start, end, tracks } = createThreads(transitTestChart())(MOMENT, years, BIRTH, LAST);
		expect(tracks.map(({ id }) => id)).toEqual([...TRANSIT_BODIES]);
		for (const { points } of tracks) {
			expect(points[0].jd).toBe(start);
			expect(points.at(-1)?.jd).toBe(end);
			expect(points.slice(1, -1).every(({ jd }) => jd % step === 0)).toBe(true);
			expect(points.every(({ lon }) => lon >= 0 && lon < 360)).toBe(true);
			const gaps = points.slice(1).map(({ jd }, i) => jd - points[i].jd);
			expect(Math.min(...gaps)).toBeGreaterThan(0);
			expect(Math.max(...gaps)).toBeLessThanOrEqual(step);
		}
	});

	it.each(ZODIACS)('hold the natal, current and passing longitudes of the chart (%s)', (zodiac) => {
		const chart = transitTestChart(true, zodiac);
		const { tracks } = createThreads(chart)(MOMENT, 10, BIRTH, LAST);
		for (const { id, natal, current, points } of tracks) {
			expect(natal).toBe(chart.points.find((p) => p.id === id)?.lon);
			expect(current).toBeCloseTo(bodyPosition(MOMENT, id, zodiac).lon, 9);
			for (const { jd, lon } of [points[0], points[200], points[points.length - 1]]) {
				expect(lon).toBeCloseTo(bodyPosition(jd, id, zodiac).lon, 9);
			}
		}
	});

	it('keep the retrograde loops', () => {
		const { tracks } = createThreads(transitTestChart())(MOMENT, 10, BIRTH, LAST);
		for (const { points } of tracks) {
			const steps = points.slice(1).map(({ lon }, i) => ((lon - points[i].lon + 540) % 360) - 180);
			expect(steps.some((s) => s > 0)).toBe(true);
			expect(steps.some((s) => s < 0)).toBe(true);
		}
	});

	it('give the current place even when the moment is outside the limits', () => {
		const moment = BIRTH - 1000;
		const { start, tracks } = createThreads(transitTestChart())(moment, 10, BIRTH, LAST);
		expect(start).toBe(BIRTH);
		expect(tracks[0].current).toBeCloseTo(bodyPosition(moment, 'jupiter', 'tropical').lon, 9);
	});

	it('refuse a broken position and do not keep it', () => {
		const threads = createThreads(transitTestChart());
		sky.fake = (_, body) => (body === 'pluto' ? NaN : 100);
		expect(() => threads(MOMENT, 10, BIRTH, LAST)).toThrow('pluto');
		sky.fake = () => 100;
		const { tracks } = threads(MOMENT, 10, BIRTH, LAST);
		expect(tracks.every(({ points }) => points.every(({ lon }) => lon === 100))).toBe(true);
	});
});

describe('the cost of a view', () => {
	it('is the two ends and the moment for a small step', () => {
		const threads = createThreads(transitTestChart());
		let samples = 0;
		const calls = countCalls(() => {
			samples = threads(MOMENT, 30, BIRTH, LAST).tracks[0].points.length;
		});
		expect(calls).toBe((samples + 1) * PLANETS);
		expect(countCalls(() => threads(MOMENT + MINUTE, 30, BIRTH, LAST))).toBe(3 * PLANETS);
		expect(countCalls(() => threads(MOMENT + MINUTE, 30, BIRTH, LAST))).toBe(0);
	});

	it('is only the moment while the view rests against its limits', () => {
		const threads = createThreads(transitTestChart());
		threads(MOMENT, 100, BIRTH, LAST);
		expect(countCalls(() => threads(MOMENT + MINUTE, 100, BIRTH, LAST))).toBe(PLANETS);
	});

	it('stays small through a long scrub, and what was pushed out comes back the same', () => {
		const threads = createThreads(transitTestChart());
		const first = threads(MOMENT, 30, BIRTH, LAST);
		const scrub = countCalls(() => {
			for (let i = 1; i <= 1500; i++) threads(MOMENT + i * MINUTE, 30, BIRTH, LAST);
		});
		// Three moments a step, and at most one new grid point in the day this covers.
		expect(scrub).toBeLessThanOrEqual((1500 * 3 + 1) * PLANETS);
		expect(threads(MOMENT, 30, BIRTH, LAST)).toEqual(first);
	});

	it('is not shared between charts, and shared points cannot be changed', () => {
		const chart = transitTestChart();
		const { tracks } = createThreads(chart)(MOMENT, 10, BIRTH, LAST);
		expect(Object.isFrozen(tracks[0].points[1])).toBe(true);
		const calls = countCalls(() => createThreads(chart)(MOMENT, 10, BIRTH, LAST));
		expect(calls).toBe((tracks[0].points.length + 1) * PLANETS);
	});
});

describe('the projection', () => {
	const DEGREES = Array.from({ length: 3600 }, (_, i) => i / 10);
	const CENTRES: [number, number, number][] = [
		[0, 100, 125],
		[0.5, 200, 150],
		[1, 300, 175]
	];

	it.each(CENTRES)('puts the ring at %s around %s, %s, with its size', (fraction, x, y) => {
		const ring = DEGREES.map((lon) => projectThread(lon, fraction, 0));
		const xs = ring.map((p) => p.x);
		const ys = ring.map((p) => p.y);
		expect((Math.max(...xs) + Math.min(...xs)) / 2).toBeCloseTo(x, 3);
		expect((Math.max(...ys) + Math.min(...ys)) / 2).toBeCloseTo(y, 3);
		expect((Math.max(...xs) - Math.min(...xs)) / 2).toBeCloseTo(45, 3);
		expect(Math.max(...ring.map((p) => Math.hypot(p.x - x, p.y - y)))).toBeCloseTo(95, 3);
		expect(Math.min(...xs, ...ys)).toBeGreaterThan(0);
		expect(Math.max(...xs)).toBeLessThan(400);
		expect(Math.max(...ys)).toBeLessThan(300);
	});

	it('is a true cylinder without perspective', () => {
		// The screen parts of three perpendicular unit vectors: two across the ring and one along the axis. The first two
		// leave exactly one direction for the third, and it must be the axis on screen.
		const centre = { x: 100, y: 125 };
		const [a, b] = [0, 90].map((lon) => {
			const p = projectThread(lon, 0, 0);
			return { x: (p.x - centre.x) / 95, y: (p.y - centre.y) / 95 };
		});
		const xx = 1 - a.x ** 2 - b.x ** 2;
		const yy = 1 - a.y ** 2 - b.y ** 2;
		const xy = -(a.x * a.y + b.x * b.y);
		expect(xx).toBeGreaterThan(0);
		expect(xx * yy - xy ** 2).toBeCloseTo(0, 9);
		expect(xy / xx).toBeCloseTo(50 / 200, 9);
	});

	it('moves every longitude straight along the axis with time', () => {
		for (const lon of [0, 77, 180, 301]) {
			const from = projectThread(lon, 0, 20);
			const to = projectThread(lon, 0.25, 20);
			expect(to.x - from.x).toBeCloseTo(50, 9);
			expect(to.y - from.y).toBeCloseTo(12.5, 9);
		}
	});

	it('runs counterclockwise from the right, and turns with the rotation', () => {
		expect(projectThread(0, 0, 0).x).toBeGreaterThan(100);
		expect(projectThread(90, 0, 0).y).toBeLessThan(125);
		expect(projectThread(180, 0, 0).x).toBeLessThan(100);
		const turned = projectThread(40, 0.3, 65);
		const plain = projectThread(105, 0.3, 0);
		expect(turned.x).toBeCloseTo(plain.x, 9);
		expect(turned.y).toBeCloseTo(plain.y, 9);
		const wrapped = projectThread(400, 0.3, 65);
		expect(wrapped.x).toBeCloseTo(turned.x, 9);
		expect(wrapped.y).toBeCloseTo(turned.y, 9);
	});
});
