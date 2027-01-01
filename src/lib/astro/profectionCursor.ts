import { ageAt, birthday, MAX_PROFECTION_AGE, profectionYear } from './profections';

const UNIX_EPOCH_JD = 2440587.5;
const MINUTES_PER_DAY = 1440;
const MS_PER_MINUTE = 60_000;

/**
 * Tolerance for Julian day rounding, in minutes (6 ms). One floating point step of a modern
 * Julian day is about 0.04 ms, so this absorbs accumulated noise and stays far below a minute.
 */
const NOISE_MINUTES = 1e-4;

const MINUTE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export interface ProfectionCursor {
	/** Completed years, 0 to MAX_PROFECTION_AGE. */
	age: number;
	/** Monthly part of the profection year, 0 to 11. */
	part: number;
	/** The requested moment, clamped to the supported range but not rounded. */
	jd: number;
}

function minutesOf(jd: number): number {
	return (jd - UNIX_EPOCH_JD) * MINUTES_PER_DAY;
}

function jdOf(minutes: number): number {
	return UNIX_EPOCH_JD + minutes / MINUTES_PER_DAY;
}

/** Finds the profection year and month containing a moment. Each part includes its start only. */
export function cursorAt(birth: number, jd: number): ProfectionCursor {
	const last = birthday(birth, MAX_PROFECTION_AGE + 1) - 1 / MINUTES_PER_DAY;
	const moment = Number.isNaN(jd) ? birth : Math.min(last, Math.max(birth, jd));

	// A boundary that went through the minute field can land a hair before the computed one.
	const probe = moment + NOISE_MINUTES / MINUTES_PER_DAY;
	const age = Math.min(MAX_PROFECTION_AGE, Math.max(0, ageAt(birth, probe)));

	// Month boundaries do not depend on the rising sign, so any valid sign works here.
	const months = profectionYear(birth, 0, age)?.months ?? [];
	const started = months.filter((month) => month.start <= probe).length;

	return { age, part: Math.max(0, started - 1), jd: moment };
}

/** Formats the nearest UTC minute for an HTML datetime-local field. */
export function toMinute(jd: number): string {
	return new Date(Math.round(minutesOf(jd)) * MS_PER_MINUTE).toISOString().slice(0, 16);
}

/** Reads a datetime-local value as UTC. Returns null for malformed or impossible dates. */
export function fromMinute(value: string): number | null {
	if (!MINUTE_PATTERN.test(value)) return null;

	const ms = Date.parse(`${value}Z`);
	if (Number.isNaN(ms)) return null;

	// Some engines roll 30 February or 24:00 forward, so the value must survive a round trip.
	if (new Date(ms).toISOString().slice(0, 16) !== value) return null;

	return jdOf(ms / MS_PER_MINUTE);
}

/** Returns the first whole UTC minute on or after a boundary, ignoring floating point noise. */
export function monthStart(jd: number): number {
	return jdOf(Math.ceil(minutesOf(jd) - NOISE_MINUTES));
}
