import type { BodyId } from '$lib/astro/types';
import type { Locale } from '$lib/i18n/locales';
import type { WheelLine } from '$lib/wheel/aspectLines';

/**
 * The Chart API's wire types. The Telegram bot keeps its own copy of these.
 * Requests must send `content-type: application/json` (SvelteKit answers 403 to form-like content types).
 */
/**
 * The API computes from the given lat/lon/tz. When `id` is set, `name` must be the `label` that /api/places
 * returned for it. Echo lookupName when available so links use the canonical shard.
 */
export interface ApiPlace {
	id: number | null;
	name: string;
	lookupName?: string;
	lat: number;
	lon: number;
	tz: string;
}

export interface ChartRequest {
	/** YYYY-MM-DD */
	date: string;
	/** HH:MM, 24-hour; null when unknown */
	time: string | null;
	place: ApiPlace;
	overlap?: 'earlier' | 'later';
	lang: Locale;
}

export interface ApiPoint {
	id: BodyId;
	lon: number;
	sign: number;
	house: number | null;
	retrograde: boolean;
}

export interface ChartData {
	timeKnown: boolean;
	moonUncertain: boolean;
	offsetMinutes: number;
	points: ApiPoint[];
	cusps: number[] | null;
	lines: WheelLine[];
}

export type ChartReply =
	| { status: 'ok'; chart: ChartData; siteUrl: string }
	| { status: 'overlap'; earlierOffsetMinutes: number; laterOffsetMinutes: number }
	| { status: 'gap'; suggestedTime: string }
	| { status: 'invalid'; field: 'date' | 'time' | 'place' | 'lang' };
