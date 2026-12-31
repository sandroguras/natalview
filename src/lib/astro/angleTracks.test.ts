import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAngleTracks, type Angle, type Band } from './angleTracks';
import { buildChart } from './chart';
import type * as Ephemeris from './ephemeris';
import { houseData, initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';
import { monthStart } from './profectionCursor';
import { DEFAULT_SETTINGS, type Chart, type HouseSystem, type Zodiac } from './types';

/** Counts the calculations and can replace the angles with invented ones. */
const sky = vi.hoisted(() => ({
	calls: 0,
	fake: null as ((jd: number) => { asc: number; mc: number }) | null
}));

vi.mock('./ephemeris', async (importOriginal) => {
	const original = await importOriginal<typeof Ephemeris>();
	return {
		...original,
		houseData: (...args: Parameters<typeof original.houseData>) => {
			sky.calls++;
			const real = original.houseData(...args);
			return sky.fake ? { ...real, ...sky.fake(args[0]) } : real;
		}
	};
});

// Invented places and dates, not anyone's birth data.
const FROM = julianDayUT(2031, 3, 10, 0);
const HOUR = 60;
const TWO_DAYS = 48 * HOUR;
const ANGLES: Angle[] = ['asc', 'mc'];

/** The whole minute this many minutes after FROM. */
const at = (minutes: number) => monthStart(FROM + minutes / 1440);
const minutesOf = (jd: number) => Math.round((jd - FROM) * 1440);

function chartAt(lat: number, zodiac: Zodiac = 'tropical', houseSystem: HouseSystem = 'placidus'): Chart {
	const settings = { ...DEFAULT_SETTINGS, zodiac, houseSystem };
	return buildChart({ jdUT: FROM, lat, lon: 20, timeKnown: true, settings });
}

/** Runs of equal signs, from a separate calculation of every minute. */
function directBands(chart: Chart, first: number, until: number): Record<Angle, Band[]> {
	const { lat, lon, settings } = chart.input;
	const found: Record<Angle, Band[]> = { asc: [], mc: [] };
	for (let minute = first; minute < until; minute++) {
		const data = houseData(at(minute), lat, lon, settings.houseSystem, settings.zodiac);
		for (const angle of ANGLES) {
			const sign = Math.floor(data[angle] / 30);
			const last = found[angle].at(-1);
			if (last?.sign === sign) last.end = at(minute + 1);
			else found[angle].push({ start: at(minute), end: at(minute + 1), sign });
		}
	}
	return found;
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

describe('bands', () => {
	const cases: [number, Zodiac, HouseSystem][] = [
		[0, 'tropical', 'placidus'],
		[48, 'tropical', 'placidus'],
		[48, 'sidereal-lahiri', 'whole-sign'],
		[-35, 'sidereal-lahiri', 'koch'],
		[60, 'tropical', 'equal'],
		[-65, 'tropical', 'placidus'],
		[66.5, 'tropical', 'placidus'],
		[75, 'tropical', 'regiomontanus'],
		[-78, 'sidereal-lahiri', 'whole-sign']
	];

	it.each(cases)('match every minute calculated directly, at %s° (%s, %s)', (lat, zodiac, houseSystem) => {
		const chart = chartAt(lat, zodiac, houseSystem);
		expect(createAngleTracks(chart).bands(FROM, at(TWO_DAYS))).toEqual(directBands(chart, 0, TWO_DAYS));
	});

	it('go through the signs in order away from the poles, but not within the polar circle', () => {
		const inOrder = (bands: Band[]) => bands.slice(1).every((b, i) => b.sign === (bands[i].sign + 1) % 12);
		const middle = createAngleTracks(chartAt(48)).bands(FROM, at(TWO_DAYS));
		expect(inOrder(middle.asc)).toBe(true);
		expect(inOrder(middle.mc)).toBe(true);
		expect(middle.asc.length).toBeGreaterThanOrEqual(24);
		expect(inOrder(createAngleTracks(chartAt(75)).bands(FROM, at(TWO_DAYS)).asc)).toBe(false);
	});

	it('are cut to the window, and empty for an empty one', () => {
		const tracks = createAngleTracks(chartAt(48));
		const { asc, mc } = tracks.bands(at(100), at(100 + HOUR));
		for (const bands of [asc, mc]) {
			expect(bands[0].start).toBe(at(100));
			expect(bands.at(-1)?.end).toBe(at(100 + HOUR));
		}
		expect(tracks.bands(FROM, FROM)).toEqual({ asc: [], mc: [] });
	});

	it('are the same whatever was calculated before', () => {
		const chart = chartAt(52, 'sidereal-lahiri');
		const tracks = createAngleTracks(chart);
		for (const minute of [2000, 500, 1301, 359, 360, 2879]) tracks.signAt(at(minute), 'asc');
		for (const minute of [77, 1440, 2500]) tracks.ingress(at(minute), 'mc', -1, FROM, at(TWO_DAYS));
		expect(tracks.bands(FROM, at(TWO_DAYS))).toEqual(directBands(chart, 0, TWO_DAYS));
	});
});

describe('signs that change in adjacent minutes', () => {
	/** Invented: Pisces, one minute each of Aries, Taurus and Aries, then a jump to Libra. */
	const jumpy = (jd: number) => {
		const minute = minutesOf(jd);
		const asc = minute < 10 ? 355 : minute === 11 ? 35 : minute < 13 ? 5 : 185;
		return { asc, mc: 100 };
	};

	it('each get a band', () => {
		const tracks = createAngleTracks(chartAt(75));
		sky.fake = jumpy;
		expect(tracks.bands(FROM, at(20))).toEqual({
			asc: [
				{ start: at(0), end: at(10), sign: 11 },
				{ start: at(10), end: at(11), sign: 0 },
				{ start: at(11), end: at(12), sign: 1 },
				{ start: at(12), end: at(13), sign: 0 },
				{ start: at(13), end: at(20), sign: 6 }
			],
			mc: [{ start: at(0), end: at(20), sign: 3 }]
		});
	});

	it('are found one by one in both directions, within inclusive bounds', () => {
		const tracks = createAngleTracks(chartAt(75));
		sky.fake = jumpy;
		const next = (minute: number, max = 100) => tracks.ingress(at(minute), 'asc', 1, FROM, at(max));
		const previous = (minute: number, min = 0) => tracks.ingress(at(minute), 'asc', -1, at(min), at(100));
		expect([5, 10, 11, 12].map((minute) => next(minute))).toEqual([at(10), at(11), at(12), at(13)]);
		expect(next(13)).toBeNull();
		expect(next(5, 10)).toBe(at(10));
		expect(next(5, 9)).toBeNull();
		expect([20, 13, 12, 11].map((minute) => previous(minute))).toEqual([at(13), at(12), at(11), at(10)]);
		expect(previous(10)).toBeNull();
		expect(previous(20, 13)).toBe(at(13));
		expect(previous(20, 14)).toBeNull();
		expect(tracks.ingress(at(5), 'mc', 1, FROM, at(100))).toBeNull();
	});

	it('are looked for up to 24 hours away', () => {
		const tracks = createAngleTracks(chartAt(75));
		sky.fake = (jd) => ({ asc: minutesOf(jd) < 1441 ? 15 : 45, mc: 100 });
		const search = (minute: number, direction: -1 | 1) =>
			tracks.ingress(at(minute), 'asc', direction, at(-5000), at(5000));
		expect(search(1, 1)).toBe(at(1441));
		expect(search(0, 1)).toBeNull();
		expect(search(2881, -1)).toBe(at(1441));
		expect(search(2882, -1)).toBeNull();
	});
});

describe('ingress and signAt', () => {
	it.each([48, -65, 75])('agree with the bands at %s°', (lat) => {
		const chart = chartAt(lat, 'sidereal-lahiri');
		const bands = directBands(chart, 0, TWO_DAYS);
		const tracks = createAngleTracks(chart);
		for (const angle of ANGLES) {
			const starts = bands[angle].slice(1).map((band) => band.start);
			for (let minute = 1440; minute < TWO_DAYS; minute += 97) {
				const moment = at(minute);
				const band = bands[angle].find((b) => moment >= b.start && moment < b.end);
				expect(tracks.signAt(moment, angle)).toBe(band?.sign);
				const day = (start: number) => Math.abs(minutesOf(start) - minute) <= 1440;
				const next = starts.find((start) => start > moment && day(start)) ?? null;
				const previous = starts.findLast((start) => start < moment && day(start)) ?? null;
				expect(tracks.ingress(moment, angle, 1, at(1), at(TWO_DAYS - 1))).toBe(next);
				expect(tracks.ingress(moment, angle, -1, at(1), at(TWO_DAYS - 1))).toBe(previous);
			}
		}
	});

	it('refuse invalid moments and coordinates', () => {
		const chart = chartAt(48);
		const tracks = createAngleTracks(chart);
		expect(() => tracks.signAt(NaN, 'asc')).toThrow(TypeError);
		expect(() => tracks.bands(FROM, Infinity)).toThrow(TypeError);
		expect(() => tracks.ingress(NaN, 'mc', 1, FROM, at(10))).toThrow(TypeError);
		expect(() => createAngleTracks({ ...chart, input: { ...chart.input, lat: 91 } })).toThrow(RangeError);
	});
});

describe('the cost of a view', () => {
	it('is far below one calculation a minute away from the poles', () => {
		const tracks = createAngleTracks(chartAt(52));
		expect(countCalls(() => tracks.bands(FROM, at(TWO_DAYS)))).toBeLessThan(TWO_DAYS / 3);
	});

	it('is at most one calculation a minute near the poles, shared by both angles', () => {
		const tracks = createAngleTracks(chartAt(75));
		expect(countCalls(() => tracks.bands(FROM, at(TWO_DAYS)))).toBeLessThanOrEqual(TWO_DAYS);
	});

	it.each([52, 75])('is at most one calculation for each minute moved, and none to zoom in, at %s°', (lat) => {
		const tracks = createAngleTracks(chartAt(lat));
		tracks.bands(FROM, at(TWO_DAYS));
		for (let moved = 1; moved <= 30; moved++) {
			expect(countCalls(() => tracks.bands(at(moved), at(TWO_DAYS + moved)))).toBeLessThanOrEqual(1);
		}
		expect(countCalls(() => tracks.bands(at(600), at(600 + HOUR)))).toBe(0);
		expect(countCalls(() => tracks.bands(FROM, at(TWO_DAYS)))).toBe(0);
	});

	it('comes back once a long journey has pushed a view out of the cache, with the same result', () => {
		const tracks = createAngleTracks(chartAt(52));
		const first = tracks.bands(FROM, at(TWO_DAYS));
		for (let day = 1; day <= 20; day++) tracks.bands(at(day * 1440), at(day * 1440 + TWO_DAYS));
		let again: Record<Angle, Band[]> | undefined;
		expect(countCalls(() => (again = tracks.bands(FROM, at(TWO_DAYS))))).toBeGreaterThan(0);
		expect(again).toEqual(first);
	});

	it('is not shared between charts', () => {
		const chart = chartAt(52);
		createAngleTracks(chart).bands(FROM, at(HOUR));
		expect(countCalls(() => createAngleTracks(chart).bands(FROM, at(HOUR)))).toBeGreaterThan(0);
	});
});
