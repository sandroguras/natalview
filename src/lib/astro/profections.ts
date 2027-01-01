import type { BodyId } from './types';

const UNIX_EPOCH_JD = 2440587.5;
const DAY_MS = 86_400_000;
export const MAX_PROFECTION_AGE = 200;

/** Traditional domicile rulers, Aries to Pisces. */
export const TRADITIONAL_RULERS: readonly BodyId[] = [
	'mars',
	'venus',
	'mercury',
	'moon',
	'sun',
	'mercury',
	'venus',
	'mars',
	'jupiter',
	'saturn',
	'saturn',
	'jupiter'
];

export interface ProfectionPeriod {
	/** Whole-sign house, 1 to 12. */
	house: number;
	/** 0 Aries to 11 Pisces. */
	sign: number;
	ruler: BodyId;
	/** Julian day, inclusive. */
	start: number;
	/** Julian day, exclusive. */
	end: number;
}

export interface ProfectionYear extends ProfectionPeriod {
	age: number;
	months: ProfectionPeriod[];
}

function requireInteger(name: string, value: number, min: number, max: number): void {
	if (!Number.isInteger(value) || value < min || value > max) {
		throw new RangeError(`${name} must be an integer from ${min} to ${max}`);
	}
}

/** UTC midnight that begins the civil day containing a Julian day. */
function utcDate(jd: number): Date {
	const date = new Date(Math.floor(jd - UNIX_EPOCH_JD) * DAY_MS);
	if (Number.isNaN(date.getTime())) throw new RangeError('Julian day is out of range');
	return date;
}

/** Julian day of the UTC birthday at the birth time of day. Feb 29 becomes Feb 28 in common years. */
export function birthday(birth: number, age: number): number {
	requireInteger('age', age, 0, Number.MAX_SAFE_INTEGER);
	const from = utcDate(birth);
	const month = from.getUTCMonth();
	const to = new Date(0);
	// setUTCFullYear keeps years 0 to 99 literal, unlike Date.UTC.
	to.setUTCFullYear(from.getUTCFullYear() + age, month, from.getUTCDate());
	if (to.getUTCMonth() !== month) to.setUTCDate(0);
	const days = (to.getTime() - from.getTime()) / DAY_MS;
	if (Number.isNaN(days)) throw new RangeError('Birthday is out of range');
	return birth + days;
}

/** Completed years at a moment, or -1 before birth. */
export function ageAt(birth: number, moment: number): number {
	const years = utcDate(moment).getUTCFullYear() - utcDate(birth).getUTCFullYear();
	if (moment < birth) return -1;
	return moment < birthday(birth, years) ? years - 1 : years;
}

function period(rising: number, offset: number, start: number, end: number): ProfectionPeriod {
	const sign = (rising + offset) % 12;
	const ruler = TRADITIONAL_RULERS[sign];
	if (!ruler) throw new RangeError('Sign is out of range');
	return { house: (offset % 12) + 1, sign, ruler, start, end };
}

/** Annual profection with twelve equal months, or null when the Ascendant is unknown. */
export function profectionYear(birth: number, rising: number | null, age: number): ProfectionYear | null {
	requireInteger('age', age, 0, MAX_PROFECTION_AGE);
	const start = birthday(birth, age);
	const end = birthday(birth, age + 1);
	if (rising === null) return null;
	requireInteger('rising', rising, 0, 11);

	const boundary = (index: number): number => (index === 12 ? end : start + ((end - start) * index) / 12);
	const months = Array.from({ length: 12 }, (_, index) =>
		period(rising, age + index, boundary(index), boundary(index + 1))
	);
	return { age, ...period(rising, age, start, end), months };
}
