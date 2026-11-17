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
import { ADDRESS, buildPrompt, RULE_LENGTH, RULE_LENGTH_SHORT, GENDER_NOTES, LANGUAGE_NAMES, pairNames, personName } from './prompt';
import en from '$lib/i18n/messages/en';
import ru from '$lib/i18n/messages/ru';
import { pairLabels } from '$lib/content/pair';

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
		expect(system).toContain('never use letters or characters from another writing system');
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

	it('writes about a saved person by their Sun sign, marked, never sending a name', () => {
		const req = singleRequest(known, 'love', 'ru', true);
		if (req.mode !== 'single') throw new Error('single expected');
		const n = personName(req.chart, ru);
		expect(ru.signs).toContain(n.a);
		const { system, user } = buildPrompt(req, n);
		expect(system).toContain(`called "${n.a}" on the site`);
		expect(system).toMatch(/third person/);
		expect(system).toContain(`"⟦A:${n.a}⟧"`);
		expect(system).toContain(`Focus: love and relationships: how ${n.a} loves`);
		expect(system).not.toContain('writing a personal reading');
		expect(JSON.stringify(req)).not.toMatch(/Tanya|Таня/);
		expect(user).not.toContain('⟦');
		// The visitor's own chart: no marks, spoken to as "you".
		expect(buildPrompt(singleRequest(known, 'love', 'ru')).system).not.toContain('⟦');
	});

	it('drops houses, the Ascendant and the MC when the time is unknown', () => {
		const { system, user } = buildPrompt(singleRequest(unknown, 'personality', 'en'));
		expect(system).toContain('The birth time is unknown');
		expect(user).not.toContain('HOUSE CUSPS');
	});
});

describe('short single-chart prompt', () => {
	it('is the default prompt without opts, and with short: false', () => {
		const req = singleRequest(known, 'love', 'en');
		expect(buildPrompt(req, undefined, {})).toEqual(buildPrompt(req));
		expect(buildPrompt(req, undefined, { short: false })).toEqual(buildPrompt(req));
		expect(buildPrompt(req).system).toContain(RULE_LENGTH);
	});

	it('swaps only the length rule', () => {
		const req = singleRequest(known, 'love', 'en');
		const full = buildPrompt(req);
		const short = buildPrompt(req, undefined, { short: true });
		expect(short.system).toBe(full.system.replace(RULE_LENGTH, RULE_LENGTH_SHORT));
		expect(short.user).toBe(full.user);
		expect(short.schema).toBe(full.schema);
		expect(RULE_LENGTH_SHORT).toMatch(/2 sections/);
		expect(RULE_LENGTH_SHORT).toMatch(/300 to 350 words/);
		expect(RULE_LENGTH_SHORT).toMatch(/at most one section/);
		expect(RULE_LENGTH_SHORT).not.toMatch(/—|–/);
	});
});

describe('pair prompt', () => {
	it('names the two people by their Sun signs, as the pair page does, never A and B', async () => {
		const { pairA, pairBNoTime } = await pairFixture();
		const req = pairRequest(pairA, pairBNoTime, findCrossAspects(pairA, pairBNoTime), 'love', 'en');
		if (req.mode !== 'pair') throw new Error('pair expected');
		const names = pairNames(req.a, req.b, en);
		expect(names).toEqual({ a: pairLabels(pairA, pairBNoTime, en).a, b: pairLabels(pairA, pairBNoTime, en).b });
		const { system, user } = buildPrompt(req, names);
		expect(system).toContain(`"${names.a}" and "${names.b}"`);
		expect(system).toMatch(/never "A", "B"/);
		expect(system).not.toMatch(/name them only as A and B/i);
		expect(system).toContain(`say whose planet is whose by name, for example "${names.a}'s Mars is opposite ${names.b}'s Moon"`);
		expect(system).toMatch(/never "one of you" or "the other"/);
		expect(system).toContain(`${names.b}'s birth time is unknown`);
		expect(system).not.toContain(`${names.a}'s birth time is unknown`);
		expect(system.toLowerCase()).toContain('never call a relationship doomed');
		expect(system).toContain('Focus: love and romance');
		expect(user).toContain(`PERSON A, called "${names.a}"`);
		expect(user).toContain(`PERSON B, called "${names.b}"`);
		expect(user).toContain('ASPECTS BETWEEN THE CHARTS');
		expect(user).not.toMatch(/Kyiv|Lisbon|1979|1992/);
		// Without marks (the Telegram bot's API), nothing about them.
		expect(system).not.toContain('⟦');
	});

	it('asks for the two people to be marked when the site wants saved names, never sending a name', async () => {
		const { pairA, pairB } = await pairFixture();
		const req = pairRequest(pairA, pairB, findCrossAspects(pairA, pairB), 'love', 'ru', true);
		if (req.mode !== 'pair') throw new Error('pair expected');
		const names = pairNames(req.a, req.b, ru);
		const { system, user } = buildPrompt(req, names);
		expect(system).toContain(`⟦A:…⟧ around each mention of ${names.a}`);
		expect(system).toContain(`"⟦A:${names.a}⟧ and ⟦B:${names.b}⟧"`);
		expect(system).toMatch(/inflected as the sentence needs/);
		expect(system).toMatch(/never in headings/);
		expect(JSON.stringify(req)).not.toMatch(/Tanya|You|Ты/);
		expect(user).not.toContain('⟦');
	});

	it('uses the names in the visitor\'s language and numbers a shared sign', async () => {
		const { pairA, pairB } = await pairFixture();
		const req = pairRequest(pairA, pairB, findCrossAspects(pairA, pairB), 'love', 'ru');
		if (req.mode !== 'pair') throw new Error('pair expected');
		expect(pairNames(req.a, req.b, ru)).toEqual({ a: pairLabels(pairA, pairB, ru).a, b: pairLabels(pairA, pairB, ru).b });
		const twins = pairNames(req.a, req.a, en);
		expect(twins.a).not.toBe(twins.b);
		expect(twins.a).toMatch(/1$/);
		expect(twins.b).toMatch(/2$/);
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
