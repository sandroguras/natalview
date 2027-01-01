import { norm360 } from './format';
import { ageAt, birthday, MAX_PROFECTION_AGE } from './profections';
import type { Chart } from './types';

/** Years in one full round of the nine periods. */
export const FIRDARIA_CYCLE = 75;

export type FirdariaPlanet = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn';
export type FirdariaRuler = FirdariaPlanet | 'north' | 'south';

/** Where a night chart puts the lunar nodes: after Mars (early) or after all seven planets (late). */
export type NodeOrder = 'early' | 'late';

export interface FirdariaPeriod {
	ruler: FirdariaRuler;
	/** Julian day, inclusive. */
	start: number;
	/** Julian day, exclusive. */
	end: number;
}

export interface FirdariaMajor extends FirdariaPeriod {
	/** Completed years at the start and at the end. */
	fromAge: number;
	toAge: number;
	/** Seven equal parts, the first ruled by the major ruler. Empty for the lunar nodes. */
	minors: FirdariaPeriod[];
}

export interface FirdariaMoment {
	/** The nine major periods of the 75-year cycle containing the moment. */
	majors: FirdariaMajor[];
	major: FirdariaMajor;
	/** Null during a node period, which has no subdivision. */
	minor: FirdariaPeriod | null;
}

const YEARS: Readonly<Record<FirdariaRuler, number>> = {
	sun: 10,
	venus: 8,
	mercury: 13,
	moon: 9,
	saturn: 11,
	jupiter: 12,
	mars: 7,
	north: 3,
	south: 2
};

/** Descending Chaldean order, starting from the Sun. */
const CHALDEAN: readonly FirdariaPlanet[] = ['sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars'];

const DAY: readonly FirdariaRuler[] = [...CHALDEAN, 'north', 'south'];
const NIGHT: Readonly<Record<NodeOrder, readonly FirdariaRuler[]>> = {
	early: ['moon', 'saturn', 'jupiter', 'mars', 'north', 'south', 'sun', 'venus', 'mercury'],
	late: ['moon', 'saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'north', 'south']
};

/** Julian day rounding allowance, the same 1e-4 minutes that profectionCursor.ts uses, so both change together. */
const NOISE_DAYS = 1e-4 / 1440;

/**
 * Whether the Sun is above the horizon, or null without a birth time. This is the rule buildChart uses for the
 * Part of Fortune, so the two always agree.
 */
export function isDayChart(chart: Chart): boolean | null {
	if (!chart.input.timeKnown) return null;
	const sun = chart.points.find((point) => point.id === 'sun');
	const asc = chart.points.find((point) => point.id === 'asc');
	if (!sun || !asc) return null;
	return norm360(sun.lon - asc.lon) > 180;
}

/** Major rulers in order. The node order matters only at night. */
export function firdariaSequence(day: boolean, nodes: NodeOrder): readonly FirdariaRuler[] {
	return day ? DAY : NIGHT[nodes];
}

function subdivide(ruler: FirdariaRuler, start: number, end: number): FirdariaPeriod[] {
	if (ruler === 'north' || ruler === 'south') return [];
	const first = CHALDEAN.indexOf(ruler);
	// The last boundary is the major's own end, not a sum that could miss it by a rounding step.
	const boundary = (index: number): number => (index === 7 ? end : start + ((end - start) * index) / 7);
	return CHALDEAN.map((_, index) => ({
		ruler: CHALDEAN[(first + index) % 7],
		start: boundary(index),
		end: boundary(index + 1)
	}));
}

/** The nine major periods of one 75-year cycle; cycle 0 begins at birth. Majors change on UTC birthdays. */
export function firdariaCycle(birth: number, day: boolean, nodes: NodeOrder, cycle = 0): FirdariaMajor[] {
	if (!Number.isInteger(cycle) || cycle < 0) throw new RangeError('cycle must be a non-negative integer');
	let age = cycle * FIRDARIA_CYCLE;
	return firdariaSequence(day, nodes).map((ruler) => {
		const fromAge = age;
		age += YEARS[ruler];
		const start = birthday(birth, fromAge);
		const end = birthday(birth, age);
		return { ruler, start, end, fromAge, toAge: age, minors: subdivide(ruler, start, end) };
	});
}

/** The last period that has started. Periods are contiguous, so it contains the probe. */
function current<T extends FirdariaPeriod>(periods: readonly T[], probe: number): T | null {
	let found: T | null = null;
	for (const period of periods) {
		if (period.start > probe) break;
		found = period;
	}
	return found;
}

/** Periods in force at a moment, or null before birth. */
export function firdariaAt(birth: number, day: boolean, nodes: NodeOrder, moment: number): FirdariaMoment | null {
	const probe = moment + NOISE_DAYS;
	const age = ageAt(birth, probe);
	if (age < 0) return null;
	const majors = firdariaCycle(birth, day, nodes, Math.floor(age / FIRDARIA_CYCLE));
	const major = current(majors, probe);
	return major && { majors, major, minor: current(major.minors, probe) };
}

/** First Julian day the shared time cursor cannot reach. */
export function firdariaLimit(birth: number): number {
	return birthday(birth, MAX_PROFECTION_AGE + 1);
}
