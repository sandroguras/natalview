// The on-site reading: what the browser sends, what the AI writes back, and the events in between.
import type { Aspect, AspectType, BodyId, ChartSettings, HouseSystem, NodeType } from '$lib/astro/types';
import type { CrossAspect } from '$lib/astro/synastry';
import type { PairTopic } from '$lib/content/pair';
import type { Locale } from '$lib/i18n/locales';
import type { GrahaId } from '$lib/vedic/types';
import type { NatalTarget, RingBody, TransitBody } from '$lib/astro/transits';
import type { LineKind, MapPlanet } from '$lib/astro/lines';
import type { ThemeKey } from '$lib/map/places';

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

/** A reading of the sky on a chosen day over the natal chart: "Personality" means something else there, so "Overall". */
export type SkyTopic = 'overall' | 'love' | 'work';
export const SKY_TOPICS: SkyTopic[] = ['overall', 'love', 'work'];

/** The sky of the chosen day, as sent for a sky reading: positions and contacts only, never a calendar date. */
export interface SkyPayload {
	/** The chosen day relative to the visitor's today (whole days). */
	daysFromToday: number;
	/** The ten planets of the day, in RING_BODIES order, with the natal house each falls in (null without a birth time). */
	transits: { id: RingBody; lon: number; retrograde: boolean; house: number | null }[];
	/** The slow transits in orb that day; months are whole months. */
	contacts: {
		transit: TransitBody; natal: NatalTarget; type: AspectType; orb: number; applying: boolean;
		monthsSinceStart: number; monthsToExact: number | null; monthsToEnd: number;
	}[];
	/** Slow transits starting in the 12 months after the day, at most five. */
	coming: { transit: TransitBody; natal: NatalTarget; type: AspectType; monthsToStart: number }[];
}

/** The year "Your 2027" covers: its months are written one chapter each. */
export const YEAR = 2027;

/**
 * One month of the year for a "Your 2027" chapter: the ten planets in the middle of the month, the slow transits in
 * orb at any time in it (tightest orb in the month, and whether it begins, is exact or ends that month), and the
 * New and Full Moon. Never a day or a date: the page prints the exact dates itself, from its own calculation.
 */
export interface YearPayload {
	/** 1 to 12, the month of YEAR. */
	month: number;
	transits: SkyPayload['transits'];
	contacts: {
		transit: TransitBody; natal: NatalTarget; type: AspectType; orb: number; applying: boolean;
		begins: boolean; exact: boolean; ends: boolean;
	}[];
	newMoon: { lon: number; house: number | null } | null;
	fullMoon: { lon: number; house: number | null } | null;
}

/** A Stripe Checkout session id ("cs_live_…", "cs_test_…"), or the stand-in a local copy without Stripe uses. */
export const YEAR_SESSION = /^(cs_(live|test)_[A-Za-z0-9]{8,200}|dev_paid)$/;

/**
 * A city as sent for a city reading: its name (as the map lists it, never the birth place), its country's ISO code
 * (empty for a looked-up place, whose name then carries its region and country), and the reader's lines within
 * 700 km of it, nearest first.
 */
export interface CityPayload {
	name: string;
	country: string;
	lines: { planet: MapPlanet; kind: LineKind; km: number; side: 'east' | 'west' }[];
}
/** The longest city name a city reading takes, in characters. */
export const CITY_NAME_MAX_CHARS = 60;
/** At most this many of the city's lines are sent. */
export const CITY_MAX_LINES = 8;

/** The longest question a visitor can ask about a chart, in characters (the Telegram bot allows the same). */
export const QUESTION_MAX_CHARS = 300;

export type ReadingRequest =
	/** `marks`: the chart is a saved person's, not the visitor's: about them by their Sun sign, each mention marked (⟦A:…⟧). */
	| { mode: 'single'; topic: ReadingTopic; locale: Locale; chart: ChartPayload; marks?: true }
	/** `marks`: mark each mention of the two people in the text (⟦A:…⟧, ⟦B:…⟧), for the site to show saved names. */
	| { mode: 'pair'; topic: PairTopic; locale: Locale; a: ChartPayload; b: ChartPayload; cross: CrossAspect[]; marks?: true }
	| { mode: 'vedic'; topic: ReadingTopic; locale: Locale; chart: VedicPayload }
	| { mode: 'sky'; topic: SkyTopic; locale: Locale; chart: ChartPayload; sky: SkyPayload }
	/** One city of the map, for the theme the map shows: what its lines may bring, tied to the natal chart. */
	| { mode: 'city'; topic: ThemeKey; locale: Locale; chart: ChartPayload; city: CityPayload }
	/**
	 * One question in the visitor's own words about a natal chart: the only free text the endpoint takes (at most
	 * QUESTION_MAX_CHARS). `marks`: the chart is a saved person's, as for a single reading.
	 */
	| { mode: 'question'; locale: Locale; chart: ChartPayload; question: string; marks?: true }
	/** A month of "Your 2027": January is free, the other months need the paid Checkout session (`session`). */
	| { mode: 'year'; locale: Locale; chart: ChartPayload; year: YearPayload; session?: string };

export type QuestionRequest = Extract<ReadingRequest, { mode: 'question' }>;

/** Whose placement a basis item is: 'none' in a single reading; 'sky' for the chosen day's planets in a sky reading. */
export type Owner = 'A' | 'B' | 'none' | 'sky';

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
