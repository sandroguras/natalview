import { describe, expect, it } from 'vitest';
import { norm360 } from './format';
import { birthday, TRADITIONAL_RULERS } from './profections';
import { releasingAt, type ReleaseLevel, type ReleasePeriod } from './releasing';
import { DEFAULT_SETTINGS, type BodyId, type Chart, type Point } from './types';

const birth = 2451545;
const limit = birthday(birth, 201);
const SECOND = 1 / 86_400;
const YEAR_LENGTHS = [360, 365.25];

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

/** With the Sun and Moon together, both lots fall on the Ascendant. */
function lotsIn(sign: number): Chart {
	const asc = sign * 30 + 15;
	return chartWith(asc + 90, asc + 90, asc);
}

const activeOf = ({ periods, active }: ReleaseLevel): ReleasePeriod => periods[active];
const signsOf = ({ periods }: ReleaseLevel): number[] => periods.map(({ sign }) => sign);

describe('lots', () => {
	const day = chartWith(285, 345, 15);
	const night = chartWith(105, 165, 15);

	it('releases from the lots of the sect', () => {
		// The Moon is 60° ahead of the Sun: 15° + 60° is in Gemini, 15° - 60° in Aquarius.
		expect(signsOf(releasingAt(day, birth, 'fortune', 360)[0])[0]).toBe(2);
		expect(signsOf(releasingAt(day, birth, 'spirit', 360)[0])[0]).toBe(10);
		expect(signsOf(releasingAt(night, birth, 'fortune', 360)[0])[0]).toBe(10);
		expect(signsOf(releasingAt(night, birth, 'spirit', 360)[0])[0]).toBe(2);
	});

	it('is empty without a birth time, an Ascendant or Fortune', () => {
		expect(releasingAt(chartWith(285, 345, 15, false), birth, 'spirit', 360)).toEqual([]);
		for (const missing of ['asc', 'fortune']) {
			const chart = { ...day, points: day.points.filter(({ id }) => id !== missing) };
			expect(releasingAt(chart, birth, 'spirit', 360)).toEqual([]);
			expect(releasingAt(chart, birth, 'fortune', 360)).toEqual([]);
		}
	});
});

describe.each(YEAR_LENGTHS)('releasing with a year of %d days', (yearDays) => {
	const month = yearDays / 12;

	it('starts all four levels at birth in the sign of the lot', () => {
		const levels = releasingAt(lotsIn(0), birth, 'spirit', yearDays);
		expect(levels).toHaveLength(4);
		[12, 1, 1 / 12, 1 / 144].forEach((months, index) => {
			expect(levels[index].active).toBe(0);
			expect(activeOf(levels[index])).toMatchObject({ start: birth, sign: 0, ruler: 'mars', bond: false });
			expect(activeOf(levels[index]).end).toBeCloseTo(birth + 15 * months * month, 6);
		});
	});

	it('includes each start, excludes each end and absorbs a rounding step', () => {
		const levels = releasingAt(lotsIn(0), birth + 9860, 'spirit', yearDays);
		levels.forEach((level, index) => {
			const current = activeOf(level);
			const at = (moment: number) => activeOf(releasingAt(lotsIn(0), moment, 'spirit', yearDays)[index]);
			expect(at(current.start)).toEqual(current);
			expect(at(current.end - SECOND)).toEqual(current);
			expect(at(current.end).start).toBe(current.end);
			expect(at(current.end - 1e-9).start).toBe(current.end);
		});
	});

	it('tiles every active parent with subperiods clipped to its end', () => {
		for (let sign = 0; sign < 12; sign++) {
			for (const days of [0, 450, 1234.56, 9860, 20_000, 50_000]) {
				const moment = birth + days;
				const levels = releasingAt(lotsIn(sign), moment, 'fortune', yearDays);
				levels.forEach((level, index) => {
					const { periods } = level;
					const current = activeOf(level);
					expect(current.start).toBeLessThanOrEqual(moment + SECOND);
					expect(current.end).toBeGreaterThan(moment);
					periods.slice(1).forEach((period, i) => expect(period.start).toBe(periods[i].end));
					for (const period of periods) {
						// The shortest possible period is one tick, about five hours.
						expect(period.end - period.start).toBeGreaterThan(0.2);
						expect(period.ruler).toBe(TRADITIONAL_RULERS[period.sign]);
					}
					if (index === 0) return;
					const parent = activeOf(levels[index - 1]);
					expect(periods[0]).toMatchObject({ start: parent.start, sign: parent.sign });
					expect(periods[periods.length - 1].end).toBe(parent.end);
				});
			}
		}
	});

	it.each([
		[2, 1],
		[3, 1 / 12],
		[4, 1 / 144]
	])('loosens the bond at level %i', (level, months) => {
		// A Leo parent spans 228 counts: 211 for the full round, then 17 of Aquarius.
		const unit = months * month;
		const levels = releasingAt(lotsIn(4), birth + 211.5 * unit, 'spirit', yearDays);
		const row = levels[level - 1];
		expect(signsOf(row)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 10]);
		expect(row.periods.map(({ bond }) => bond)).toEqual([...Array<boolean>(12).fill(false), true]);
		expect(row.active).toBe(12);
		expect(activeOf(row).ruler).toBe('saturn');
		expect(activeOf(row).start).toBeCloseTo(birth + 211 * unit, 6);
		expect(activeOf(row).end).toBeCloseTo(birth + 228 * unit, 6);
	});

	it('continues in order after the jump and clips the last subperiod', () => {
		const { periods } = releasingAt(lotsIn(10), birth, 'spirit', yearDays)[1];
		expect(periods.map(({ sign }) => sign)).toEqual([
			10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 4, 5, 6, 7, 8, 9, 10, 11, 0
		]);
		expect(periods.filter(({ bond }) => bond)).toEqual([periods[12]]);
		const last = periods[periods.length - 1];
		expect(last.end - last.start).toBeCloseTo(6 * month, 6);
		expect(last.end).toBeCloseTo(birth + 30 * yearDays, 6);
	});

	it('covers the supported lifetime at level 1 without a jump', () => {
		const [top] = releasingAt(lotsIn(0), birth, 'spirit', yearDays);
		expect(signsOf(top)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
		expect(top.periods.some(({ bond }) => bond)).toBe(false);
		expect(top.periods[11].end).toBeGreaterThan(limit);
		expect(releasingAt(lotsIn(0), limit - 1 / 1440, 'spirit', yearDays)[0].active).toBe(11);
	});
});

describe('releasingAt', () => {
	it('changes level 2 on the exact day in a 360-day year', () => {
		const at = (moment: number) => activeOf(releasingAt(lotsIn(0), moment, 'spirit', 360)[1]);
		expect(at(birth + 450 - SECOND)).toMatchObject({ sign: 0, end: birth + 450 });
		expect(at(birth + 450)).toMatchObject({ sign: 1, start: birth + 450, end: birth + 690 });
	});

	it('leaves out level 1 periods that start after the limit', () => {
		// From Gemini, the closing Taurus period starts at 203: before the limit only in 360-day years.
		expect(releasingAt(lotsIn(2), birth, 'spirit', 360)[0].periods).toHaveLength(12);
		expect(releasingAt(lotsIn(2), birth, 'spirit', 365.25)[0].periods).toHaveLength(11);
	});

	it('uses 360 days by default', () => {
		const moment = birth + 9860;
		expect(releasingAt(lotsIn(0), moment, 'spirit')).toEqual(releasingAt(lotsIn(0), moment, 'spirit', 360));
	});

	it('is empty before birth and from the limit on', () => {
		expect(releasingAt(lotsIn(0), birth - SECOND, 'spirit', 360)).toEqual([]);
		expect(releasingAt(lotsIn(0), limit, 'spirit', 360)).toEqual([]);
	});

	it('rejects invalid input', () => {
		expect(() => releasingAt(lotsIn(0), NaN, 'spirit', 360)).toThrow(RangeError);
		for (const yearDays of [0, -360, 365, NaN]) {
			expect(() => releasingAt(lotsIn(0), birth, 'spirit', yearDays)).toThrow(RangeError);
		}
	});
});
