import { describe, expect, it } from 'vitest';
import texts from './meanings/en.json';
import { HOUSE_BODIES, PAIR_KEYS, aspectText, houseText, toneOf, type MeaningTexts } from './meanings';

const FORBIDDEN = /\b(death|die|dies|dying|illness|disease|disaster|divorce|bankrupt|guarantee[ds]?|will (?:never|always))\b/i;
const en = texts as MeaningTexts;
const all = [...Object.values(en.houses).flat(), ...Object.values(en.pairs).flat(), ...Object.values(en.aspectTypes)] as string[];

describe('meanings/en.json', () => {
	it('has 12 house texts for each body and no others', () => {
		expect(Object.keys(en.houses).sort()).toEqual([...HOUSE_BODIES].sort());
		for (const body of HOUSE_BODIES) expect(en.houses[body], body).toHaveLength(12);
	});

	it('has three texts for every pair of planets and angles, and no other pairs', () => {
		expect(PAIR_KEYS).toHaveLength(66);
		expect(Object.keys(en.pairs).sort()).toEqual([...PAIR_KEYS].sort());
		for (const k of PAIR_KEYS) expect(en.pairs[k], k).toHaveLength(3);
	});

	it('has a text for each kind of aspect', () => {
		expect(Object.keys(en.aspectTypes).sort()).toEqual(['conjunction', 'opposition', 'sextile', 'square', 'trine']);
	});

	it('keeps every text between 20 and 200 characters', () => {
		for (const t of all) {
			expect(t.trim().length, t).toBeGreaterThan(20);
			expect(t.length, t).toBeLessThanOrEqual(200);
		}
	});

	it('avoids fatalistic and medical wording', () => {
		for (const t of all) expect(t, t).not.toMatch(FORBIDDEN);
	});
});

describe('houseText', () => {
	it('reads the 1st house at index 0', () => expect(houseText(en, 'sun', 1)).toBe(en.houses.sun![0]));
	it('reads the 12th house', () => expect(houseText(en, 'chiron', 12)).toBe(en.houses.chiron![11]));
	it('has nothing without a birth time', () => expect(houseText(en, 'sun', null)).toBeNull());
	it('has nothing for Fortune', () => expect(houseText(en, 'fortune', 3)).toBeNull());
});

describe('aspectText', () => {
	it('groups the aspects into blend, flow and tension', () => {
		expect(['conjunction', 'sextile', 'trine', 'square', 'opposition'].map((t) => toneOf(t as never))).toEqual([0, 1, 1, 2, 2]);
	});
	it('finds a pair in either order', () => {
		expect(aspectText(en, 'moon', 'sun', 'square').pair).toBe(en.pairs['sun-moon'][2]);
		expect(aspectText(en, 'sun', 'moon', 'trine').pair).toBe(en.pairs['sun-moon'][1]);
		expect(aspectText(en, 'mc', 'venus', 'conjunction').pair).toBe(en.pairs['venus-mc'][0]);
	});
	it('still explains the aspect for a pair without its own text', () => {
		const t = aspectText(en, 'node', 'sun', 'sextile');
		expect(t.pair).toBeNull();
		expect(t.type).toBe(en.aspectTypes.sextile);
	});
});
