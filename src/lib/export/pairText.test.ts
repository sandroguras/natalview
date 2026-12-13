import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { findCrossAspects, type CrossAspect } from '$lib/astro/synastry';
import { buildChart } from '$lib/astro/chart';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { pairFixture, type PairFixture } from '$lib/astro/__fixtures__/pair';
import en from '$lib/i18n/messages/en';
import ru from '$lib/i18n/messages/ru';
import { buildPairAiText, PAIR_TEXT_FILENAME } from './pairText';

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
		const order = [
			'PERSON A (Sun in Leo)\nBirth time: known',
			'PERSON B (Sun in Gemini)\nBirth time: known',
			'Settings (both): tropical zodiac, Placidus houses, mean node',
			"ASPECTS BETWEEN THE CHARTS (Person A's body first, orb)"
		].map(at);
		expect(order.every((i) => i >= 0)).toBe(true);
		expect([...order].sort((x, y) => x - y)).toEqual(order);
	});
	it("puts the other chart's house on each line, and all natal points in", () => {
		const t = full();
		expect(t).toMatch(/^Lilith .*, in B's house \d+$/m);
		expect(t).toMatch(/^Sun .*, in A's house \d+$/m);
	});
	it('lists cross-aspects tightest first', () => {
		const lines = full()
			.split('\n')
			.filter((l) => /^A \w+ \w+ B \w+ \(/.test(l));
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
		expect(t).toContain('PERSON B (Sun in Gemini)\nBirth time: unknown');
		expect(t).toContain("Person B's birth time is unknown:");
		expect(t).not.toContain("in B's house");
		expect(t).toMatch(/^Sun .*, in A's house \d+$/m);
	});
	it('names the house system from B when only A has no time', () => {
		const aNoTime = buildChart({
			jdUT: julianDayUT(1979, 8, 23, 9),
			lat: 50.4547,
			lon: 30.5238,
			timeKnown: false,
			settings: DEFAULT_SETTINGS
		});
		const t = buildPairAiText(
			aNoTime,
			{ ...f.metaA, time: null },
			f.pairB,
			f.metaB,
			findCrossAspects(aNoTime, f.pairB),
			'love',
			en
		);
		expect(t).toContain("in B's house");
		expect(t).toMatch(/Settings \(both\): .*, \w[\w ]* houses, /);
	});
	it('never gives either birth date, time, place or zone', () => {
		const secrets = [f.metaA, f.metaB].flatMap((m) => [
			m.date,
			m.time!,
			m.placeLabel,
			m.tz,
			String(m.lat),
			String(m.lon)
		]);
		const t = buildPairAiText(f.pairA, f.metaA, f.pairBNoTime, f.metaBNoTime, crossNoTime, 'love', en);
		for (const text of [full(), t]) for (const s of [...secrets, 'Born', 'UTC']) expect(text).not.toContain(s);
		expect(PAIR_TEXT_FILENAME).toBe('natal-pair.txt');
	});
	it('matches the recorded English texts', () => {
		expect(full()).toBe(fixture('ai-pair-love.en.txt'));
		const t = buildPairAiText(f.pairA, f.metaA, f.pairBNoTime, f.metaBNoTime, crossNoTime, 'love', en);
		expect(t).toBe(fixture('ai-pair-unknown.en.txt'));
	});
});
