import { Instant, LocalDateTime, ZoneId, ZoneOffset } from '@js-joda/core';
import '@js-joda/timezone';
import { julianDayUT } from '$lib/astro/julian';

export interface BirthTimeInput {
	/** YYYY-MM-DD */
	date: string;
	/** HH:mm, or null when the birth time is unknown */
	time: string | null;
	/** IANA zone id */
	tz: string;
	lon: number;
	/** An offset to use instead of the zone's. One of a repeated hour's two, to the minute, is that hour. */
	offsetOverrideMinutes?: number;
	overlap?: 'earlier' | 'later';
}

export type BirthTimeResult =
	| {
			status: 'ok';
			jdUT: number;
			utcIso: string;
			/** Exact offset, including the seconds of historic mean times. */
			offsetSeconds: number;
			/** offsetSeconds rounded to whole minutes, for display and manual edits. */
			offsetMinutes: number;
			dst: boolean;
			lmt: boolean;
			pre1970: boolean;
			timeKnown: boolean;
			/** The clocks went through this time twice, and the offset is one of the two: the zone can't say which. */
			repeated: boolean;
			yearNote: 'none' | 'limited-testing';
	  }
	| { status: 'overlap'; earlierOffsetMinutes: number; laterOffsetMinutes: number }
	| { status: 'gap'; suggestedTime: string }
	| { status: 'out-of-range' };

const pad = (n: number) => String(n).padStart(2, '0');

export function formatOffset(minutes: number): string {
	const sign = minutes < 0 ? '−' : '+';
	const m = Math.abs(minutes);
	return `UTC${sign}${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** Like formatOffset, with seconds shown only when the offset has them (UTC+00:09:21). */
export function formatOffsetSeconds(seconds: number): string {
	const sign = seconds < 0 ? '−' : '+';
	const s = Math.abs(seconds);
	const base = `UTC${sign}${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}`;
	return s % 60 ? `${base}:${pad(s % 60)}` : base;
}

/**
 * End of the zone's first era (its local mean time) in epoch ms, or null for zones without one (UTC, Etc/*).
 * js-joda's previousTransition() misses LMT → mean-time switches that kept the same offset (Paris 1891,
 * Dublin 1880), so we read the first era boundary from the bundled tz data.
 */
function lmtEnd(rules: unknown): number | null {
	const untils = (rules as { _tzdbInfo?: { untils?: number[] } })._tzdbInfo?.untils;
	if (!untils || untils.length < 2 || !Number.isFinite(untils[0])) return null;
	return untils[0];
}

/**
 * What the zone says about a local time: its offsets (two when the clocks went through it twice, none when they
 * skipped it), and whether it was still on local mean time.
 */
function zoneTime(tz: string, local: LocalDateTime) {
	const rules = ZoneId.of(tz).rules();
	const valid = rules.validOffsets(local);
	const end = lmtEnd(rules);
	const lmt = end !== null && local.toInstant(valid[0] ?? ZoneOffset.UTC).toEpochMilli() < end;
	return { rules, valid, lmt };
}

const toMinutes = (offset: ZoneOffset) => Math.round(offset.totalSeconds() / 60);

/**
 * The one of a repeated hour's two offsets that `minutes` stands for; null at any other time, or in a zone that can't
 * be read.
 */
function repeatedHour(tz: string, local: LocalDateTime, minutes: number) {
	try {
		const { rules, valid, lmt } = zoneTime(tz, local);
		const offset = !lmt && valid.length === 2 ? valid.find((o) => toMinutes(o) === minutes) : undefined;
		return offset ? { offset, dst: rules.isDaylightSavings(local.toInstant(offset)) } : null;
	} catch {
		return null;
	}
}

export function resolveBirthTime(input: BirthTimeInput): BirthTimeResult {
	const [y, mo, d] = input.date.split('-').map(Number);
	if (y < 1800 || y > 2399) return { status: 'out-of-range' };
	const timeKnown = input.time !== null;
	const [h, mi] = (input.time ?? '12:00').split(':').map(Number);
	const local = LocalDateTime.of(y, mo, d, h, mi);

	let offsetSeconds: number;
	let dst = false;
	let lmt = false;
	let repeated = false;

	if (input.offsetOverrideMinutes !== undefined) {
		const hour = repeatedHour(input.tz, local, input.offsetOverrideMinutes);
		repeated = hour !== null;
		dst = hour?.dst ?? false;
		offsetSeconds = hour ? hour.offset.totalSeconds() : input.offsetOverrideMinutes * 60;
	} else {
		const { rules, valid, lmt: meanTime } = zoneTime(input.tz, local);
		if (meanTime) {
			lmt = true;
			offsetSeconds = Math.round(input.lon * 240);
		} else if (valid.length === 0) {
			const after = rules.transition(local).dateTimeAfter();
			return { status: 'gap', suggestedTime: `${pad(after.hour())}:${pad(after.minute())}` };
		} else if (valid.length === 2 && !input.overlap) {
			return {
				status: 'overlap',
				earlierOffsetMinutes: toMinutes(valid[0]),
				laterOffsetMinutes: toMinutes(valid[1])
			};
		} else {
			const chosen = valid.length === 2 && input.overlap === 'later' ? valid[1] : valid[0];
			offsetSeconds = chosen.totalSeconds();
			repeated = valid.length === 2;
			dst = rules.isDaylightSavings(local.toInstant(chosen));
		}
	}

	const instant: Instant = local.toInstant(ZoneOffset.ofTotalSeconds(offsetSeconds));
	const utc = LocalDateTime.ofInstant(instant, ZoneOffset.UTC);
	const utcIso = `${utc.year()}-${pad(utc.monthValue())}-${pad(utc.dayOfMonth())}T${pad(utc.hour())}:${pad(utc.minute())}:${pad(utc.second())}Z`;
	return {
		status: 'ok',
		jdUT: julianDayUT(
			utc.year(),
			utc.monthValue(),
			utc.dayOfMonth(),
			utc.hour() + utc.minute() / 60 + utc.second() / 3600
		),
		utcIso,
		offsetSeconds,
		offsetMinutes: Math.round(offsetSeconds / 60),
		dst,
		lmt,
		pre1970: y < 1970,
		timeKnown,
		repeated,
		yearNote: y < 1900 || y > 2100 ? 'limited-testing' : 'none'
	};
}
