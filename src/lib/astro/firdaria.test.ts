import { describe, expect, it } from 'vitest';
import {
	firdariaAt,
	firdariaCycle,
	firdariaLimit,
	firdariaSequence,
	isDayChart,
	type FirdariaMoment,
	type NodeOrder
} from './firdaria';
import { monthStart } from './profectionCursor';
import { birthday } from './profections';
import { DEFAULT_SETTINGS, type BodyId, type Chart, type Point } from './types';

function jd(year: number, month: number, day: number, hour = 0, minute = 0): number {
	return Date.UTC(year, month - 1, day, hour, minute) / 86_400_000 + 2440587.5;
}

const birth = jd(2001, 6, 15, 18, 7);
const leapBirth = jd(2000, 2, 29, 6);
const SECOND = 1 / 86_400;

const VARIANTS: { name: string; day: boolean; nodes: NodeOrder; rulers: string[]; ages: number[] }[] = [
	{
		name: 'day',
		day: true,
		nodes: 'late',
		rulers: ['sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars', 'north', 'south'],
		ages: [10, 18, 31, 40, 51, 63, 70, 73, 75]
	},
	{
		name: 'night, nodes last',
		day: false,
		nodes: 'late',
		rulers: ['moon', 'saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'north', 'south'],
		ages: [9, 20, 32, 39, 49, 57, 70, 73, 75]
	},
	{
		name: 'night, nodes after Mars',
		day: false,
		nodes: 'early',
		rulers: ['moon', 'saturn', 'jupiter', 'mars', 'north', 'south', 'sun', 'venus', 'mercury'],
		ages: [9, 20, 32, 39, 42, 44, 54, 62, 75]
	}
];

function known(from: number, day: boolean, nodes: NodeOrder, moment: number): FirdariaMoment {
	const result = firdariaAt(from, day, nodes, moment);
	if (!result) throw new Error('Expected a period');
	return result;
}

function chartWith(sun: number, asc: number | null, timeKnown = true): Chart {
	const point = (id: BodyId, lon: number): Point => ({
		id,
		lon,
		speed: 1,
		retrograde: false,
		sign: Math.floor(lon / 30),
		house: null
	});
	return {
		input: { jdUT: birth, lat: 0, lon: 0, timeKnown, settings: DEFAULT_SETTINGS },
		points: [point('sun', sun), ...(asc === null ? [] : [point('asc', asc)])],
		cusps: null,
		houseSystemUsed: null,
		aspects: [],
		elements: { fire: [], earth: [], air: [], water: [] },
		modes: { cardinal: [], fixed: [], mutable: [] },
		moonUncertain: !timeKnown
	};
}

describe('isDayChart', () => {
	it('puts the Sun above the horizon in the half of the zodiac behind the Ascendant', () => {
		expect(isDayChart(chartWith(80, 100))).toBe(true);
		expect(isDayChart(chartWith(120, 100))).toBe(false);
	});

	it('works across 0° Aries', () => {
		expect(isDayChart(chartWith(350, 10))).toBe(true);
		expect(isDayChart(chartWith(10, 350))).toBe(false);
	});

	it('is unknown without a birth time or an Ascendant', () => {
		expect(isDayChart(chartWith(80, 100, false))).toBeNull();
		expect(isDayChart(chartWith(80, null))).toBeNull();
	});
});

describe.each(VARIANTS)('firdaria cycle: $name', ({ day, nodes, rulers, ages }) => {
	const majors = firdariaCycle(birth, day, nodes);

	it('follows the ruler order and lengths to 75 years', () => {
		expect(majors.map(({ ruler }) => ruler)).toEqual(rulers);
		expect(majors.map(({ toAge }) => toAge)).toEqual(ages);
		expect(majors.map(({ fromAge }) => fromAge)).toEqual([0, ...ages.slice(0, -1)]);
	});

	it.each([
		['ordinary', birth],
		['leap day', leapBirth]
	])('changes majors exactly on birthdays (%s birth)', (_, from) => {
		const periods = firdariaCycle(from, day, nodes);
		expect(periods[0].start).toBe(from);
		expect(periods.map(({ end }) => end)).toEqual(ages.map((age) => birthday(from, age)));
		periods.slice(1).forEach((period, i) => expect(period.start).toBe(periods[i].end));
	});

	it('tiles each planetary major with seven equal parts and leaves the nodes whole', () => {
		for (const major of majors) {
			if (major.ruler === 'north' || major.ruler === 'south') {
				expect(major.minors).toEqual([]);
				continue;
			}
			expect(major.minors).toHaveLength(7);
			expect(major.minors[0].ruler).toBe(major.ruler);
			expect(new Set(major.minors.map(({ ruler }) => ruler)).size).toBe(7);
			let cursor = major.start;
			for (const minor of major.minors) {
				expect(minor.start).toBe(cursor);
				expect(minor.end - minor.start).toBeCloseTo((major.end - major.start) / 7, 6);
				cursor = minor.end;
			}
			expect(cursor).toBe(major.end);
		}
	});

	it('includes each start, excludes each end and survives rounding up to a whole minute', () => {
		for (const [i, major] of majors.entries()) {
			expect(known(birth, day, nodes, major.start).major).toEqual(major);
			expect(known(birth, day, nodes, monthStart(major.start)).major).toEqual(major);
			if (i > 0) expect(known(birth, day, nodes, major.start - SECOND).major).toEqual(majors[i - 1]);

			for (const [j, minor] of major.minors.entries()) {
				expect(known(birth, day, nodes, minor.start).minor).toEqual(minor);
				expect(known(birth, day, nodes, monthStart(minor.start)).minor).toEqual(minor);
				if (j > 0) expect(known(birth, day, nodes, minor.start - SECOND).minor).toEqual(major.minors[j - 1]);
			}
		}
	});

	it.each([75, 150])('starts again at age %i', (age) => {
		const start = birthday(birth, age);
		const before = known(birth, day, nodes, start - SECOND);
		expect(before.major.ruler).toBe(rulers[8]);
		expect(before.major.end).toBe(start);

		const after = known(birth, day, nodes, start);
		expect(after.major).toMatchObject({ ruler: rulers[0], start, fromAge: age });
		expect(after.minor?.ruler).toBe(rulers[0]);
		expect(after.majors.map(({ ruler }) => ruler)).toEqual(rulers);
		expect(after.majors[8].end).toBe(birthday(birth, age + 75));
	});
});

describe('firdariaAt', () => {
	it('matches the time explorer reference: Mercury major, Mars sub-period', () => {
		const reference = known(2451545, true, 'late', 2451545 + 9860);
		expect(reference.major.ruler).toBe('mercury');
		expect(reference.minor?.ruler).toBe('mars');
	});

	it('rotates the sub-rulers in descending Chaldean order', () => {
		const [moon] = firdariaCycle(birth, false, 'late');
		expect(moon.minors.map(({ ruler }) => ruler)).toEqual([
			'moon',
			'saturn',
			'jupiter',
			'mars',
			'sun',
			'venus',
			'mercury'
		]);
	});

	it('separates the two night orders only after Mars', () => {
		const at = (nodes: NodeOrder, age: number) => known(birth, false, nodes, birthday(birth, age));
		expect(at('early', 38).major.ruler).toBe('mars');
		expect(at('late', 38).major.ruler).toBe('mars');
		expect(at('early', 39)).toMatchObject({ major: { ruler: 'north' }, minor: null });
		expect(at('late', 39)).toMatchObject({ major: { ruler: 'sun' }, minor: { ruler: 'sun' } });
		expect(at('early', 42)).toMatchObject({ major: { ruler: 'south' }, minor: null });
	});

	it('ignores the node order by day', () => {
		expect(firdariaSequence(true, 'early')).toEqual(firdariaSequence(true, 'late'));
	});

	it('is null before birth and starts at birth', () => {
		expect(firdariaAt(birth, true, 'late', birth - SECOND)).toBeNull();
		expect(known(birth, true, 'late', birth).major.ruler).toBe('sun');
	});

	it('absorbs a floating point step below a boundary', () => {
		const start = birthday(birth, 10);
		expect(known(birth, true, 'late', start - 1e-9).major.ruler).toBe('venus');
	});

	it('rejects invalid input', () => {
		expect(() => firdariaAt(birth, true, 'late', NaN)).toThrow(RangeError);
		for (const cycle of [-1, 0.5, NaN]) {
			expect(() => firdariaCycle(birth, true, 'late', cycle)).toThrow(RangeError);
		}
	});
});

describe('firdariaLimit', () => {
	it('ends with the shared cursor, inside the third cycle', () => {
		const limit = firdariaLimit(birth);
		expect(limit).toBe(birthday(birth, 201));
		expect(known(birth, false, 'late', limit - 1 / 1440).major).toMatchObject({ ruler: 'venus', fromAge: 199 });
	});
});
