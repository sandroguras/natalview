import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { findCrossAspects } from '$lib/astro/synastry';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import { pairFixture } from '$lib/astro/__fixtures__/pair';
import { FIX_DATE, FIX_META } from '$lib/i18n/__fixtures__/inputs';
import { LOCALES } from '$lib/i18n/locales';
import { pairRequest, singleRequest } from '$lib/reading/payload';
import { ADDRESS, buildPrompt, GENDER_NOTES, LANGUAGE_NAMES } from './prompt';

let known: Chart;
let unknown: Chart;

beforeAll(async () => {
	await initEphemeris();
	const at = { jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, settings: DEFAULT_SETTINGS };
	known = buildChart({ ...at, timeKnown: true });
	unknown = buildChart({ ...at, timeKnown: false });
});

describe('single-chart prompt', () => {
	it('states the rules, the language and the focus', () => {
		const { system } = buildPrompt(singleRequest(known, 'personality', 'en'));
		expect(system).toContain('Write the whole reading in English');
		expect(system).toContain('Focus: personality');
		expect(system).toContain("Never assume the reader's gender");
		expect(system).not.toMatch(/follow-up/i);
		expect(system).toContain('Never use long dashes');
		expect(system).not.toContain('{');
	});

	it('carries the chart without any birth data', () => {
		const { user } = buildPrompt(singleRequest(known, 'love', 'en'));
		for (const part of ['NATAL CHART', 'Settings:', 'PLANETS AND POINTS', 'HOUSE CUSPS', 'ASPECTS (orb)']) expect(user).toContain(part);
		expect(user).not.toMatch(/Born|Lisbon|1992|38\.71/);
	});

	it('adds the gender-neutral note in Russian, none in English, Turkish, Chinese, Japanese', () => {
		expect(buildPrompt(singleRequest(known, 'work', 'ru')).system).toContain('Russian');
		expect(buildPrompt(singleRequest(known, 'work', 'ru')).system).toContain(GENDER_NOTES.ru);
		for (const l of ['en', 'tr', 'zh', 'ja'] as const) expect(GENDER_NOTES[l]).toBeUndefined();
	});

	it('uses the site’s own form of address', () => {
		expect(buildPrompt(singleRequest(known, 'work', 'fr')).system).toContain(ADDRESS.fr);
		expect(ADDRESS.fr).toMatch(/vous/);
		expect(ADDRESS.de).toMatch(/du/);
	});

	it('drops houses, the Ascendant and the MC when the time is unknown', () => {
		const { system, user } = buildPrompt(singleRequest(unknown, 'personality', 'en'));
		expect(system).toContain('The birth time is unknown');
		expect(user).not.toContain('HOUSE CUSPS');
	});
});

describe('pair prompt', () => {
	it('names A and B, both charts and the aspects between them', async () => {
		const { pairA, pairBNoTime } = await pairFixture();
		const { system, user } = buildPrompt(pairRequest(pairA, pairBNoTime, findCrossAspects(pairA, pairBNoTime), 'love', 'en'));
		expect(system).toContain("Person B's birth time is unknown");
		expect(system).not.toContain("Person A's birth time is unknown");
		expect(system.toLowerCase()).toContain('never call a relationship doomed');
		expect(system).toContain('Focus: love and romance');
		for (const part of ['PERSON A', 'PERSON B', 'ASPECTS BETWEEN THE CHARTS']) expect(user).toContain(part);
		expect(user).not.toMatch(/Kyiv|Lisbon|1979|1992/);
	});
});

describe('language tables', () => {
	it('has a name and a form of address for every language', () => {
		for (const l of LOCALES) {
			expect(LANGUAGE_NAMES[l], l).toBeTruthy();
			expect(ADDRESS[l], l).toBeTruthy();
		}
	});
	it('has gender notes exactly for the languages that need them', () => {
		expect(Object.keys(GENDER_NOTES).sort()).toEqual(['de', 'es', 'fr', 'it', 'pl', 'pt', 'ro', 'ru', 'uk']);
	});
});
