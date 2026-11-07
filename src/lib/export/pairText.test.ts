import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { findCrossAspects, type CrossAspect } from '$lib/astro/synastry';
import { buildChart } from '$lib/astro/chart';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { pairFixture, type PairFixture } from '$lib/astro/__fixtures__/pair';
import en from '$lib/i18n/messages/en';
import ru from '$lib/i18n/messages/ru';
import { aiUrl } from './aiLinks';
import { buildPairAiText, PAIR_LINK_MAX, pairLinkText, pairTxtFilename } from './pairText';

const fixture = (name: string) => readFileSync(`src/lib/i18n/__fixtures__/${name}`, 'utf8');

let f: PairFixture;
let cross: CrossAspect[];
let crossNoTime: CrossAspect[];
beforeAll(async () => {
	f = await pairFixture();
	cross = findCrossAspects(f.pairA, f.pairB);
	crossNoTime = findCrossAspects(f.pairA, f.pairBNoTime);
});

const full = () => buildPairAiText(f.pairA, f.metaA, f.pairB, f.metaB, cross, 'love', en);
const dataPart = (t: string) => t.slice(t.indexOf('PERSON A'));

describe('buildPairAiText', () => {
	it('starts with the intro, then the focus and the guidelines', () => {
		const t = full();
		expect(t.startsWith(en.aiPair.intro.join('\n'))).toBe(true);
		expect(t).toContain('Focus: Love & romance.');
		expect(t).toContain(en.aiPair.guidelines.join('\n'));
	});
	it('has no answerIn line in English and ends the prompt with it in Russian', () => {
		expect(full()).not.toContain(ru.ai.answerIn);
		const t = buildPairAiText(f.pairA, f.metaA, f.pairB, f.metaB, cross, 'love', ru);
		const prompt = t.slice(0, t.indexOf('PERSON A'));
		expect(prompt.trimEnd().endsWith(ru.ai.answerIn)).toBe(true);
	});
	it('lays out the sections in order with Sun signs', () => {
		const t = full();
		const at = (s: string) => t.indexOf(s);
		const order = ['PERSON A (Sun in Leo)', 'Born: 1979-08-23', 'PERSON B (Sun in Gemini)', 'Born: 1992-06-03',
			'Settings (both): tropical zodiac, Placidus houses, mean node',
			"ASPECTS BETWEEN THE CHARTS (Person A's body first, orb)"].map(at);
		expect(order.every((i) => i >= 0)).toBe(true);
		expect([...order].sort((x, y) => x - y)).toEqual(order);
	});
	it("puts the other chart's house on each line, and all natal points in", () => {
		const t = full();
		expect(t).toMatch(/^Lilith .*, in B's house \d+$/m);
		expect(t).toMatch(/^Sun .*, in A's house \d+$/m);
	});
	it('lists cross-aspects tightest first', () => {
		const lines = full().split('\n').filter((l) => /^A \w+ \w+ B \w+ \(/.test(l));
		expect(lines).toHaveLength(cross.length);
		const orbs = lines.map((l) => l.match(/\((\d+)°(\d+)'/)!).map((m) => +m[1] * 60 + +m[2]);
		expect([...orbs].sort((x, y) => x - y)).toEqual(orbs);
	});
	it('has no natal aspects, cusps or double spaces in the data', () => {
		const d = dataPart(full());
		expect(d).not.toContain('HOUSE CUSPS');
		expect(d).not.toContain('retrograde, ASPECTS');
		expect(d).not.toMatch(/ {2}/);
		expect(d.match(/ASPECTS/g)).toHaveLength(1);
	});
	it('handles an unknown birth time', () => {
		const t = buildPairAiText(f.pairA, f.metaA, f.pairBNoTime, f.metaBNoTime, crossNoTime, 'love', en);
		expect(t).toContain('Born: 1992-06-03, time unknown');
		expect(t).toContain("Person B's birth time is unknown:");
		expect(t).not.toContain("in B's house");
		expect(t).toMatch(/^Sun .*, in A's house \d+$/m);
	});
	it('names the house system from B when only A has no time', () => {
		const aNoTime = buildChart({ jdUT: julianDayUT(1979, 8, 23, 9), lat: 50.4547, lon: 30.5238, timeKnown: false, settings: DEFAULT_SETTINGS });
		const t = buildPairAiText(aNoTime, { ...f.metaA, time: null }, f.pairB, f.metaB, findCrossAspects(aNoTime, f.pairB), 'love', en);
		expect(t).toContain("in B's house");
		expect(t).toMatch(/Settings \(both\): .*, \w[\w ]* houses, /);
	});
	it('matches the recorded English texts', () => {
		expect(full()).toBe(fixture('ai-pair-love.en.txt'));
		const t = buildPairAiText(f.pairA, f.metaA, f.pairBNoTime, f.metaBNoTime, crossNoTime, 'love', en);
		expect(t).toBe(fixture('ai-pair-unknown.en.txt'));
	});
});

describe('pairLinkText', () => {
	it('is the full text when it fits', () => {
		const t = pairLinkText(f.pairA, f.metaA, f.pairB, f.metaB, cross, 'love', en);
		expect(t).toBe(full());
	});
	it('fits the Russian ChatGPT link for the test pair', () => {
		const t = pairLinkText(f.pairA, f.metaA, f.pairB, f.metaB, cross, 'love', ru);
		expect(aiUrl('chatgpt', t).length).toBeLessThanOrEqual(PAIR_LINK_MAX);
	});
	it('drops the widest aspects and says so when too long', () => {
		const many = Array.from({ length: 400 }, (_, i) => ({ ...cross[i % cross.length], orb: 0.01 + i * 0.01 }));
		const t = pairLinkText(f.pairA, f.metaA, f.pairB, f.metaB, many, 'love', ru);
		expect(aiUrl('chatgpt', t).length).toBeLessThanOrEqual(PAIR_LINK_MAX);
		const m = t.trimEnd().match(/\n\((\d+) wider aspects left out; copy the full text for all\)$/);
		expect(m).not.toBeNull();
		const kept = t.split('\n').filter((l) => /^A \w+ \w+ B \w+ \(/.test(l)).length;
		expect(kept + +m![1]).toBe(400);
		const full400 = buildPairAiText(f.pairA, f.metaA, f.pairB, f.metaB, many, 'love', ru);
		expect(full400).not.toContain('left out');
	});
});

describe('pairTxtFilename', () => {
	it('uses both birth dates', () => expect(pairTxtFilename(f.metaA, f.metaB)).toBe('natal-pair-1979-08-23-1992-06-03.txt'));
});
