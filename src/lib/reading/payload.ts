import { cleanSettings } from '$lib/astro/advanced';
import type { CrossAspect } from '$lib/astro/synastry';
import type { Chart } from '$lib/astro/types';
import type { PairTopic } from '$lib/content/pair';
import type { Locale } from '$lib/i18n/locales';
import type { ThemeKey } from '$lib/map/places';
import type { ChartPayload, CityPayload, QuestionRequest, ReadingRequest, ReadingTopic } from './types';

/** The computed chart only: no birth moment, coordinates or name ever leave the browser. */
export function chartPayload(c: Chart): ChartPayload {
	return {
		points: c.points.map(({ id, lon, house, retrograde }) => ({ id, lon, house, retrograde })),
		cusps: c.cusps,
		aspects: c.aspects,
		settings: cleanSettings(c.input.settings),
		houseSystemUsed: c.houseSystemUsed,
		timeKnown: c.input.timeKnown
	};
}

/** `marks`: the chart is someone else's, a saved person shown by name on the page (the bot's API never asks). */
export const singleRequest = (c: Chart, topic: ReadingTopic, locale: Locale, marks = false): ReadingRequest => ({
	mode: 'single',
	topic,
	locale,
	chart: chartPayload(c),
	...(marks ? { marks: true as const } : {})
});

/** `marks`: ask for the people's mentions to be marked (the site does; the Telegram bot's API doesn't). */
export const pairRequest = (
	a: Chart,
	b: Chart,
	cross: CrossAspect[],
	topic: PairTopic,
	locale: Locale,
	marks = false
): ReadingRequest => ({
	mode: 'pair',
	topic,
	locale,
	a: chartPayload(a),
	b: chartPayload(b),
	cross,
	...(marks ? { marks: true as const } : {})
});

/** A question in the visitor's own words about a chart; `marks` as for a single reading (a saved person's chart). */
export const questionRequest = (c: Chart, question: string, locale: Locale, marks = false): QuestionRequest => ({
	mode: 'question',
	locale,
	chart: chartPayload(c),
	question,
	...(marks ? { marks: true as const } : {})
});

/** A city of the map, for the theme on screen: the chart, the city's name and country, its lines (never the birth). */
export const cityRequest = (c: Chart, topic: ThemeKey, locale: Locale, city: CityPayload): ReadingRequest => ({
	mode: 'city',
	topic,
	locale,
	chart: chartPayload(c),
	city
});
