// The English site must read exactly as it did before texts moved into messages/en.ts.
// The fixtures were recorded from the code before that move.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import { chartSummary } from '$lib/content/placements';
import { closestContacts, contactText, pairCounts, pairLabels, PAIR_TOPICS } from '$lib/content/pair';
import { findCrossAspects } from '$lib/astro/synastry';
import { pairFixture } from '$lib/astro/__fixtures__/pair';
import textsEn from '$lib/content/texts/en.json';
import { buildAiText } from '$lib/export/aiText';
import { buildChartSvg, buildInstagramSvg, LIGHT_COLORS } from '$lib/export/chartImage';
import { castBlocker } from '$lib/form/blocker';
import en from './messages/en';
import { FIX_COLORS, FIX_DATE, FIX_META, FIX_WHEEL } from './__fixtures__/inputs';

const fixture = (name: string) => readFileSync(`src/lib/i18n/__fixtures__/${name}`, 'utf8');
const misc = JSON.parse(fixture('misc.en.json'));
let known: Chart;
let unknown: Chart;

beforeAll(async () => {
	await initEphemeris();
	known = buildChart({ jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, timeKnown: true, settings: DEFAULT_SETTINGS });
	unknown = buildChart({ jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, timeKnown: false, settings: DEFAULT_SETTINGS });
});

describe('English output is unchanged', () => {
	it('AI text for every topic', () => {
		for (const topic of ['personality', 'love', 'work', 'year'] as const) {
			expect(buildAiText(known, FIX_META, topic, en)).toBe(fixture(`ai-${topic}.en.txt`));
		}
		expect(buildAiText(unknown, { ...FIX_META, time: null }, 'personality', en)).toBe(fixture('ai-unknown.en.txt'));
	});
	it('chart image', () => {
		expect(buildChartSvg(known, FIX_META, FIX_WHEEL, FIX_COLORS, en, 'en').svg).toBe(fixture('image.en.svg'));
		expect(buildChartSvg(unknown, { ...FIX_META, time: null }, FIX_WHEEL, FIX_COLORS, en, 'en').svg).toBe(fixture('image-unknown.en.svg'));
	});
	// The picture people actually download and share: the light palette, tall sheet and 4:5 Instagram square.
	// Recorded on purpose; re-record only when the shipped picture is meant to change.
	it('shipped light pictures', () => {
		expect(buildChartSvg(known, FIX_META, FIX_WHEEL, LIGHT_COLORS, en, 'en').svg).toBe(fixture('image-light.en.svg'));
		expect(buildInstagramSvg(known, FIX_META, FIX_WHEEL, LIGHT_COLORS, en, 'en').svg).toBe(fixture('image-instagram.en.svg'));
	});
	it('summary and hints', () => {
		expect(chartSummary(textsEn, known)).toBe(misc.summary);
		expect(chartSummary(textsEn, unknown)).toBe(misc.summaryUnknown);
		expect(castBlocker({ date: '', time: '12:00', place: null, settings: DEFAULT_SETTINGS }, en)).toBe(misc.blockDate);
		expect(castBlocker({ date: '1990-03-10', time: '', place: null, settings: DEFAULT_SETTINGS }, en)).toBe(misc.blockTime);
		expect(castBlocker({ date: '1990-03-10', time: '12:00', place: null, settings: DEFAULT_SETTINGS }, en)).toBe(misc.blockPlace);
	});
	// The summary was one sentence when recorded; it is now the counts and a list of the closest contacts (each with
	// a line of its own), so the recording checks that the counts and the contacts still read the same.
	it('pair summary', async () => {
		const { pairA, pairB } = await pairFixture();
		const recorded = JSON.parse(fixture('pair.en.json'));
		const cross = findCrossAspects(pairA, pairB);
		const labels = pairLabels(pairA, pairB, en);
		for (const topic of PAIR_TOPICS) {
			const list = closestContacts(cross, topic).map((c) => contactText(c, labels, en)).join('; ');
			expect(`${pairCounts(cross, en)} The closest: ${list}.`).toBe(recorded[topic]);
		}
	});
});
