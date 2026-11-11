// The on-site reading: what the browser sends, what the AI writes back, and the events in between.
import type { Aspect, AspectType, BodyId, ChartSettings, HouseSystem, NodeType } from '$lib/astro/types';
import type { CrossAspect } from '$lib/astro/synastry';
import type { PairTopic } from '$lib/content/pair';
import type { Locale } from '$lib/i18n/locales';
import type { GrahaId } from '$lib/vedic/types';

/** The single-chart topics a reading can have. The .txt export's "year ahead" is not one (owner, 2026-11-09). */
export type ReadingTopic = 'personality' | 'love' | 'work';
export const READING_TOPICS: ReadingTopic[] = ['personality', 'love', 'work'];

/** A chart as sent for a reading: positions at full precision, never the birth date, place or a name. */
export interface ChartPayload {
	points: { id: BodyId; lon: number; house: number | null; retrograde: boolean }[];
	cusps: number[] | null;
	aspects: Aspect[];
	settings: ChartSettings;
	houseSystemUsed: HouseSystem | null;
	timeKnown: boolean;
}

/** A Vedic chart as sent for a reading: sidereal positions and the current period's lords, never a date. */
export interface VedicPayload {
	timeKnown: boolean;
	houseBase: 'lagna' | 'moon' | null;
	node: NodeType;
	/** Sidereal longitude of the lagna; null without a birth time. */
	lagna: number | null;
	/** Exactly the nine grahas, in GRAHA_ORDER. `signs` and `nakshatras` as in VedicPoint. */
	grahas: { id: GrahaId; lon: number; retrograde: boolean; signs: number[]; nakshatras: number[] }[];
	/** The current period: lords and rounded time left, never a date. null when there is none. */
	dasha: { maha: GrahaId; antar: GrahaId; mahaYearsLeft: number; antarMonthsLeft: number } | null;
}

export type ReadingRequest =
	| { mode: 'single'; topic: ReadingTopic; locale: Locale; chart: ChartPayload }
	| { mode: 'pair'; topic: PairTopic; locale: Locale; a: ChartPayload; b: ChartPayload; cross: CrossAspect[] }
	| { mode: 'vedic'; topic: ReadingTopic; locale: Locale; chart: VedicPayload };

/** Whose placement a basis item is: 'none' in a single reading. */
export type Owner = 'A' | 'B' | 'none';

/**
 * What a section rests on, as the AI names it. With `aspect` 'none' it is a placement of `body`; otherwise the
 * aspect between `body` and `other` (in a pair: A's body and B's). The page looks the numbers up in the chart.
 * In a Vedic reading `body` is a graha or the lagna, `owner` is 'none', and `aspect` is 'none' (a placement),
 * 'drishti' (`body` aspects `other` by sign) or 'period' (the current mahadasha lord, then the antardasha lord).
 */
export interface BasisRef {
	body: BodyId | GrahaId | 'lagna';
	owner: Owner;
	aspect: AspectType | 'none' | 'drishti' | 'period';
	other: BodyId | GrahaId | 'none';
}

export interface ReadingSection {
	heading: string;
	basis: BasisRef[];
	paragraphs: string[];
	strengths: string[];
	watchOut: string[];
}

export interface Reading {
	sections: ReadingSection[];
	summary: string;
}

/** One line of the reading stream (NDJSON), from the endpoint to the page. */
export type ReadingEvent =
	| { t: 'section'; section: ReadingSection }
	| { t: 'summary'; text: string }
	| { t: 'end' }
	| { t: 'error' };
