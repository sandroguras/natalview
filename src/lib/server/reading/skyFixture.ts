// A sky reading request for tests: the invented transit chart under the real sky of 13 November 2026.
// Needs initEphemeris() first.
import { noonJd, transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { transitSpans } from '$lib/astro/transits';
import type { Locale } from '$lib/i18n/locales';
import { chartPayload } from '$lib/reading/payload';
import type { ReadingRequest, SkyTopic } from '$lib/reading/types';
import { skyPayload } from '$lib/transits/skyPayload';

export type SkyRequest = Extract<ReadingRequest, { mode: 'sky' }>;

export const SKY_FIXTURE_JD = noonJd('2026-11-13');

export function skyFixture(timeKnown = true, topic: SkyTopic = 'overall', locale: Locale = 'en'): SkyRequest {
	const chart = transitTestChart(timeKnown);
	const spans = transitSpans(chart, SKY_FIXTURE_JD - 1500, SKY_FIXTURE_JD + 1500);
	return { mode: 'sky', topic, locale, chart: chartPayload(chart), sky: skyPayload(chart, spans, SKY_FIXTURE_JD, 0) };
}
