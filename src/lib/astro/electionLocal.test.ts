import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from './chart';
import { filterLocal } from './electionLocal';
import type { Condition, SearchControl, WindowJD } from './electionTypes';
import { bodyPosition, houseData, initEphemeris } from './ephemeris';
import { norm360 } from './format';
import { julianDayUT } from './julian';
import { DEFAULT_SETTINGS, type Chart, type Zodiac } from './types';

// Invented places and dates, not anyone's birth data.
const FROM = julianDayUT(2031, 3, 10, 0);
const WEEK: WindowJD = { start: FROM, end: FROM + 7 };
/** Days kept clear of a boundary when a result is compared with a direct calculation (about 9 s). */
const MARGIN = 1e-4;

const chartAt = (lat: number, lon: number, zodiac: Zodiac = 'tropical'): Chart =>
	buildChart({ jdUT: FROM, lat, lon, timeKnown: true, settings: { ...DEFAULT_SETTINGS, zodiac } });
const control = (signal = new AbortController().signal): SearchControl => ({ signal, progress: () => {} });
const days = (windows: readonly WindowJD[]) => windows.reduce((sum, w) => sum + w.end - w.start, 0);
const inside = (windows: readonly WindowJD[], t: number) => windows.some((w) => t >= w.start && t < w.end);

/** Compares membership with a direct calculation through the window, away from the found boundaries. */
function expectMatches(found: readonly WindowJD[], within: WindowJD, holds: (t: number) => boolean) {
	const edges = found.flatMap((w) => [w.start, w.end]);
	const wrong: number[] = [];
	for (let t = within.start + 0.0013; t < within.end; t += 0.0071) {
		if (edges.some((edge) => Math.abs(edge - t) < MARGIN)) continue;
		if (inside(found, t) !== holds(t)) wrong.push(t);
	}
	expect(wrong).toEqual([]);
}

beforeAll(async () => {
	await initEphemeris();
});

describe('horizon conditions', () => {
	for (const [lat, lon] of [
		[40, 75],
		[-35, -120]
	]) {
		it(`puts the Sun above the horizon when it is behind the Ascendant, at ${lat}, ${lon}`, async () => {
			const found = await filterLocal(
				chartAt(lat, lon),
				[WEEK],
				[{ kind: 'horizon', body: 'sun', above: true }],
				control()
			);
			expect(found.length).toBeGreaterThanOrEqual(7);
			expectMatches(found, WEEK, (t) => {
				const { asc } = houseData(t, lat, lon, 'whole-sign', 'tropical');
				return norm360(bodyPosition(t, 'sun', 'tropical').lon - asc) > 180;
			});
		});
	}

	it('splits the time exactly between above and below', async () => {
		const chart = chartAt(52, 20);
		const above = await filterLocal(chart, [WEEK], [{ kind: 'horizon', body: 'moon', above: true }], control());
		const below = await filterLocal(chart, [WEEK], [{ kind: 'horizon', body: 'moon', above: false }], control());
		expect(days(above) + days(below)).toBeCloseTo(7, 6);
		const all = [...above, ...below].sort((a, b) => a.start - b.start);
		for (let i = 1; i < all.length; i++) expect(all[i].start).toBe(all[i - 1].end);
	});

	it('handles the midnight Sun and the polar night above 60° latitude', async () => {
		const chart = chartAt(75, 20);
		const up: Condition[] = [{ kind: 'horizon', body: 'sun', above: true }];
		const summer = { start: julianDayUT(2031, 6, 18, 0), end: julianDayUT(2031, 6, 24, 0) };
		const winter = { start: julianDayUT(2031, 12, 18, 0), end: julianDayUT(2031, 12, 24, 0) };
		expect(await filterLocal(chart, [summer, winter], up, control())).toEqual([summer]);
	});
});

describe('house conditions', () => {
	for (const zodiac of ['tropical', 'sidereal-lahiri'] as const) {
		it(`matches whole-sign houses counted directly (${zodiac})`, async () => {
			const found = await filterLocal(
				chartAt(48, 11, zodiac),
				[WEEK],
				[{ kind: 'house', body: 'moon', house: 10 }],
				control()
			);
			expect(found.length).toBeGreaterThanOrEqual(6);
			expectMatches(found, WEEK, (t) => {
				const asc = Math.floor(houseData(t, 48, 11, 'whole-sign', zodiac).asc / 30);
				const moon = Math.floor(bodyPosition(t, 'moon', zodiac).lon / 30);
				return (moon - asc + 12) % 12 === 9;
			});
		});
	}

	it('fills the whole window with the twelve houses, at the latitude limit', async () => {
		const chart = chartAt(60, 25);
		let total = 0;
		for (let house = 1; house <= 12; house++) {
			total += days(await filterLocal(chart, [WEEK], [{ kind: 'house', body: 'mercury', house }], control()));
		}
		expect(total).toBeCloseTo(7, 5);
	});

	it('refuses houses beyond 60° in either hemisphere', async () => {
		for (const lat of [60.1, -60.1]) {
			await expect(
				filterLocal(chartAt(lat, 0), [WEEK], [{ kind: 'house', body: 'sun', house: 1 }], control())
			).rejects.toThrow(RangeError);
		}
	});
});

describe('windows', () => {
	let chart: Chart;
	const sunUp: Condition = { kind: 'horizon', body: 'sun', above: true };

	beforeAll(() => {
		chart = chartAt(40, 0);
	});

	it('clips to the input windows and keeps their exact bounds', async () => {
		// Around midday at Greenwich the Sun is up throughout.
		const first = { start: FROM + 0.45, end: FROM + 0.55 };
		// From midnight to midday: only the end survives as given.
		const second = { start: FROM + 1, end: FROM + 1.5 };
		const found = await filterLocal(chart, [first, second], [sunUp], control());
		expect(found).toHaveLength(2);
		expect(found[0]).toEqual(first);
		expect(found[1].start).toBeGreaterThan(second.start);
		expect(found[1].end).toBe(second.end);
	});

	it('joins input windows that touch', async () => {
		const [a, b, c] = [FROM + 0.45, FROM + 0.5, FROM + 0.55];
		const found = await filterLocal(
			chart,
			[
				{ start: a, end: b },
				{ start: b, end: c }
			],
			[sunUp],
			control()
		);
		expect(found).toEqual([{ start: a, end: c }]);
	});

	it('requires every condition at once', async () => {
		const tenth: Condition = { kind: 'house', body: 'moon', house: 10 };
		const [both, up, house] = await Promise.all([
			filterLocal(chart, [WEEK], [tenth, sunUp], control()),
			filterLocal(chart, [WEEK], [sunUp], control()),
			filterLocal(chart, [WEEK], [tenth], control())
		]);
		expect(both.length).toBeGreaterThan(0);
		expectMatches(both, WEEK, (t) => inside(up, t) && inside(house, t));
	});

	it('returns untouched copies when no condition is local', async () => {
		const input = [{ ...WEEK }];
		const found = await filterLocal(chart, input, [{ kind: 'phase', waxing: true }], control());
		expect(found).toEqual(input);
		expect(found[0]).not.toBe(input[0]);
	});

	it('rejects invalid searches', async () => {
		const run = (windows: WindowJD[], conditions: Condition[]) =>
			filterLocal(chart, windows, conditions, control());
		await expect(run([WEEK], Array<Condition>(9).fill(sunUp))).rejects.toThrow(RangeError);
		await expect(run([{ start: FROM, end: FROM + 366 }], [sunUp])).rejects.toThrow(RangeError);
		await expect(run([{ start: FROM, end: FROM }], [sunUp])).rejects.toThrow(RangeError);
		await expect(run([WEEK, { start: FROM + 6, end: FROM + 8 }], [sunUp])).rejects.toThrow(RangeError);
		await expect(run([WEEK], [{ kind: 'house', body: 'sun', house: 13 }])).rejects.toThrow(RangeError);
	});
});

describe('cancellation', () => {
	const year = { start: FROM, end: FROM + 365 };
	const house: Condition = { kind: 'house', body: 'moon', house: 1 };

	it('rejects with the reason when already aborted', async () => {
		const reason = new Error('Stopped before the search');
		await expect(filterLocal(chartAt(40, 0), [WEEK], [house], control(AbortSignal.abort(reason)))).rejects.toBe(
			reason
		);
	});

	it('stops in the middle of a search with the reason', async () => {
		const controller = new AbortController();
		const reason = new Error('Stopped during the search');
		const seen: number[] = [];
		const search = filterLocal(chartAt(40, 0), [year], [house], {
			signal: controller.signal,
			progress: (fraction) => {
				seen.push(fraction);
				controller.abort(reason);
			}
		});
		await expect(search).rejects.toBe(reason);
		expect(seen).toHaveLength(1);
		expect(seen[0]).toBeLessThan(1);
	});
});
