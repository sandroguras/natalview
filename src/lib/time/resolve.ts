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

export function resolveBirthTime(input: BirthTimeInput): BirthTimeResult {
	const [y, mo, d] = input.date.split('-').map(Number);
	if (y < 1800 || y > 2399) return { status: 'out-of-range' };
	const timeKnown = input.time !== null;
	const [h, mi] = (input.time ?? '12:00').split(':').map(Number);
	const local = LocalDateTime.of(y, mo, d, h, mi);

	let offsetSeconds: number;
	let dst = false;
	let lmt = false;

	if (input.offsetOverrideMinutes !== undefined) {
		offsetSeconds = input.offsetOverrideMinutes * 60;
	} else {
		const rules = ZoneId.of(input.tz).rules();
		const valid = rules.validOffsets(local);
		const probe = local.toInstant(valid[0] ?? ZoneOffset.UTC);
		const end = lmtEnd(rules);
		if (end !== null && probe.toEpochMilli() < end) {
			lmt = true;
			offsetSeconds = Math.round(input.lon * 240);
		} else if (valid.length === 0) {
			const after = rules.transition(local).dateTimeAfter();
			return { status: 'gap', suggestedTime: `${pad(after.hour())}:${pad(after.minute())}` };
		} else if (valid.length === 2 && !input.overlap) {
			return {
				status: 'overlap',
				earlierOffsetMinutes: valid[0].totalSeconds() / 60,
				laterOffsetMinutes: valid[1].totalSeconds() / 60
			};
		} else {
			const chosen = valid.length === 2 && input.overlap === 'later' ? valid[1] : valid[0];
			offsetSeconds = chosen.totalSeconds();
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
		yearNote: y < 1900 || y > 2100 ? 'limited-testing' : 'none'
	};
}
