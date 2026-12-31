import { describe, expect, it } from 'vitest';
import { norm360 } from './format';
import { birthday } from './profections';
import {
	clampToView,
	momentInView,
	placePeriod,
	timingAt,
	timingRows,
	timingTicks,
	timingViewAt,
	timingViewFrom,
	timingViewHolds,
	TIMING_SCALES,
	type TimingPeriod,
	type TimingSource,
	type TimingView
} from './timingBands';
import { DEFAULT_SETTINGS, type BodyId, type Chart, type Point } from './types';

const birth = 2451545;
const limit = birthday(birth, 201);
const MINUTE = 1 / 1440;
const SECOND = 1 / 86_400;

/** Synthetic chart whose Fortune follows the same sect rule as buildChart. */
function chartWith(sun: number, moon: number, asc: number, timeKnown = true): Chart {
	const day = norm360(sun - asc) > 180;
	const point = (id: BodyId, longitude: number): Point => {
		const lon = norm360(longitude);
		return { id, lon, speed: 1, retrograde: false, sign: Math.floor(lon / 30), house: null };
	};
	return {
		input: { jdUT: birth, lat: 0, lon: 0, timeKnown, settings: DEFAULT_SETTINGS },
		points: [
			point('sun', sun),
			point('moon', moon),
			point('fortune', day ? asc + moon - sun : asc + sun - moon),
			point('asc', asc)
		],
		cusps: null,
		houseSystemUsed: null,
		aspects: [],
		elements: { fire: [], earth: [], air: [], water: [] },
		modes: { cardinal: [], fixed: [], mutable: [] },
		moonUncertain: !timeKnown
	};
}

const night: TimingSource = {
	chart: chartWith(105, 165, 15),
	lot: 'spirit',
	yearDays: 360,
	nodeOrder: 'late'
};
const day: TimingSource = { ...night, chart: chartWith(285, 345, 15), lot: 'fortune', yearDays: 365.25 };

const IDS = ['year', 'month', 'major', 'minor', 'level1', 'level2', 'level3', 'level4'];
const rowOf = (source: TimingSource, view: TimingView, id: string, most = 240) => {
	const row = timingRows(source, view, most).find((candidate) => candidate.id === id);
	if (!row) throw new Error(`No row ${id}`);
	return row;
};

describe('views', () => {
	it.each(TIMING_SCALES)('keeps the moment in the middle half at the %s scale', (scale) => {
		for (let moment = birth + 9000; moment < birth + 13_000; moment += 77.7) {
			const view = timingViewAt(birth, moment, scale);
			const at = (moment - view.from) / (view.to - view.from);
			expect(at).toBeGreaterThanOrEqual(0.25 - 1e-6);
			expect(at).toBeLessThanOrEqual(0.75 + 1e-6);
			expect(timingViewHolds(view, birth, scale, moment)).toBe(true);
		}
	});

	it('stays between birth and the 201st birthday', () => {
		for (const scale of TIMING_SCALES) {
			expect(timingViewAt(birth, birth, scale).from).toBe(birth);
			const last = timingViewAt(birth, limit - MINUTE, scale);
			expect(last.to).toBeCloseTo(limit, 6);
			expect(last.to).toBeLessThanOrEqual(limit);
			expect(timingViewHolds(last, birth, scale, limit - MINUTE)).toBe(true);
			expect(timingViewFrom(birth, birth - 1000, scale).from).toBe(birth);
		}
	});

	it('lets go of a view for another scale or a moment outside it', () => {
		const view = timingViewFrom(birth, birth + 100, 'week');
		expect(timingViewHolds(view, birth, 'week', birth + 100)).toBe(true);
		expect(timingViewHolds(view, birth, 'day', birth + 100)).toBe(false);
		expect(timingViewHolds(view, birth, 'week', view.to)).toBe(false);
		expect(timingViewHolds(view, birth, 'week', birth + 99)).toBe(false);
		expect(timingViewHolds(view, birth + 200, 'week', birth + 101)).toBe(false);
	});

	it('picks whole minutes that never leave the view', () => {
		const view = timingViewFrom(birth, birth + 100 + 20 * SECOND, 'day');
		for (const fraction of [-1, 0, 0.123, 0.5, 0.99999, 1, 2]) {
			const jd = momentInView(view, fraction);
			expect(jd).toBeGreaterThanOrEqual(view.from);
			expect(jd).toBeLessThan(view.to);
			expect((jd - 2440587.5) * 1440).toBeCloseTo(Math.round((jd - 2440587.5) * 1440), 4);
		}
		expect(momentInView(view, 0.5)).toBeCloseTo(view.from + 0.5, 2);
		expect(clampToView(view, birth)).toBeGreaterThanOrEqual(view.from);
	});
});

describe('placePeriod', () => {
	const view: TimingView = { scale: 'week', from: 100, to: 107 };
	const period = (start: number, end: number): TimingPeriod => ({ start, end, sign: 0, ruler: 'mars', bond: false });

	it('clips the drawing and keeps the real dates', () => {
		expect(placePeriod(period(90, 200), view)).toMatchObject({
			start: 90,
			end: 200,
			left: 0,
			width: 1,
			opens: false,
			closes: false
		});
		const inside = placePeriod(period(101.75, 103.5), view);
		expect(inside).toMatchObject({ opens: true, closes: true });
		expect(inside?.left).toBeCloseTo(0.25, 10);
		expect(inside?.width).toBeCloseTo(0.25, 10);
	});

	it('leaves out periods that only touch an edge', () => {
		expect(placePeriod(period(90, 100), view)).toBeNull();
		expect(placePeriod(period(107, 110), view)).toBeNull();
		expect(placePeriod(period(90, 100 + 1e-9), view)).toBeNull();
	});
});

describe.each([
	['day', day],
	['night', night]
])('timingRows for a %s birth', (_, source) => {
	const starts = [birth, birth + 450, birth + 9860, birthday(birth, 75) - 3, limit - 4000, limit];

	it.each(TIMING_SCALES)('matches the engines across the %s scale', (scale) => {
		for (const from of starts) {
			const view = timingViewFrom(birth, from, scale);
			const rows = timingRows(source, view, 240);
			expect(rows.map(({ id }) => id)).toEqual(IDS);
			for (let i = 0; i < 40; i++) {
				const jd = momentInView(view, (i + 0.37) / 40);
				const now = timingAt(source, jd);
				for (const { id, dense, bands } of rows) {
					if (dense) continue;
					const band = bands.find(({ start, end }) => start <= jd + 1e-7 && end > jd + 1e-7);
					expect(band && { start: band.start, sign: band.sign, ruler: band.ruler }).toEqual(
						now[id] && { start: now[id].start, sign: now[id].sign, ruler: now[id].ruler }
					);
				}
			}
		}
	});

	it('tiles the whole view, apart from subperiods of the lunar nodes', () => {
		for (const scale of TIMING_SCALES) {
			for (const from of starts) {
				const view = timingViewFrom(birth, from, scale);
				for (const { id, dense, bands } of timingRows(source, view, 240)) {
					if (dense || id === 'minor') continue;
					expect(bands[0].left).toBeCloseTo(0, 6);
					expect(bands.reduce((sum, { width }) => sum + width, 0)).toBeCloseTo(1, 6);
					bands.slice(1).forEach((band, i) => expect(band.start).toBe(bands[i].end));
				}
			}
		}
	});
});

describe('timingRows', () => {
	it('leaves a real gap under a node period', () => {
		// By day the North Node rules from 70 to 73 and the South Node from 73 to 75.
		const view = timingViewFrom(birth, birthday(birth, 71), 'year');
		expect(rowOf(day, view, 'major').bands[0].ruler).toBe('north');
		expect(rowOf(day, view, 'minor')).toMatchObject({ dense: false, bands: [] });
		expect(timingAt(day, view.from + 1).minor).toBeUndefined();
	});

	it('follows the node order of a night birth', () => {
		const view = timingViewFrom(birth, birthday(birth, 40), 'year');
		expect(rowOf(night, view, 'major').bands[0].ruler).toBe('sun');
		expect(rowOf({ ...night, nodeOrder: 'early' }, view, 'major').bands[0].ruler).toBe('north');
	});

	it('marks rows that are too fine for the space instead of drawing them', () => {
		const view = timingViewFrom(birth, birth + 9860, 'decade');
		expect(rowOf(night, view, 'level4')).toEqual({ id: 'level4', dense: true, bands: [] });
		expect(rowOf(night, view, 'level3', 60).dense).toBe(true);
		expect(rowOf(night, view, 'level3', 120).dense).toBe(false);
		expect(rowOf(night, view, 'level4', Infinity).dense).toBe(true);
		expect(timingAt(night, view.from).level4).toBeDefined();
	});

	it('leaves releasing out for an unsupported year length', () => {
		const view = timingViewAt(birth, birth + 9860, 'year');
		const source = { ...night, yearDays: 365 };
		expect(timingRows(source, view, 240).map(({ id }) => id)).toEqual(IDS.slice(0, 4));
		expect(timingAt(source, birth + 9860).level1).toBeUndefined();
	});

	it('is empty without a birth time', () => {
		const source = { ...night, chart: chartWith(105, 165, 15, false) };
		expect(timingRows(source, timingViewAt(birth, birth, 'year'), 240)).toEqual([]);
		expect(timingAt(source, birth)).toEqual({});
	});
});

describe('timingTicks', () => {
	const iso = (view: TimingView, most: number) =>
		timingTicks(view, most).map(({ jd }) =>
			new Date(Math.round((jd - 2440587.5) * 86_400_000)).toISOString().slice(0, 16)
		);

	it('marks calendar boundaries in UTC', () => {
		// The birth is 1 January 2000, 12:00 UTC.
		expect(iso(timingViewFrom(birth, birth, 'decade'), 6)).toEqual([
			'2002-01-01T00:00',
			'2004-01-01T00:00',
			'2006-01-01T00:00',
			'2008-01-01T00:00'
		]);
		expect(iso(timingViewFrom(birth, birth, 'year'), 4)).toEqual([
			'2000-04-01T00:00',
			'2000-07-01T00:00',
			'2000-10-01T00:00'
		]);
		expect(iso(timingViewFrom(birth, birth, 'week'), 10)[0]).toBe('2000-01-02T00:00');
		expect(iso(timingViewFrom(birth, birth, 'day'), 4)).toEqual([
			'2000-01-01T12:00',
			'2000-01-01T18:00',
			'2000-01-02T00:00',
			'2000-01-02T06:00'
		]);
	});

	it('keeps ticks inside the view and few enough to label', () => {
		for (const scale of TIMING_SCALES) {
			for (const most of [4, 8, 14]) {
				const ticks = timingTicks(timingViewAt(birth, birth + 9860.3, scale), most);
				expect(ticks.length).toBeGreaterThan(0);
				expect(ticks.length).toBeLessThanOrEqual(most + 1);
				for (const { left } of ticks) {
					expect(left).toBeGreaterThanOrEqual(0);
					expect(left).toBeLessThan(1);
				}
			}
		}
	});
});
