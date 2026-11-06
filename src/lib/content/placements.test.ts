import { describe, expect, it } from 'vitest';
import type { Chart, Point } from '$lib/astro/types';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import texts from './texts/en.json';
import { chartSummary, placementText } from './placements';

const BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'node', 'lilith', 'chiron', 'asc'] as const;
const FORBIDDEN = /\b(death|die|dies|dying|illness|disease|disaster|divorce|bankrupt|guarantee[ds]?|will (?:never|always))\b/i;
const signs = texts.signs as Record<string, string[]>;

describe('texts.json', () => {
	for (const body of BODIES) {
		it(`has 12 texts for ${body}`, () => {
			expect(signs[body]).toHaveLength(12);
			for (const t of signs[body]) expect(t.trim().length).toBeGreaterThan(20);
		});
	}

	it('keeps every text at or under 200 characters', () => {
		for (const body of BODIES) for (const t of signs[body]) expect(t.length, t).toBeLessThanOrEqual(200);
	});

	it('avoids fatalistic and medical wording', () => {
		for (const body of BODIES) for (const t of signs[body]) expect(t, t).not.toMatch(FORBIDDEN);
	});
});

const pt = (id: Point['id'], sign: number): Point => ({ id, lon: sign * 30 + 5, speed: 1, retrograde: false, sign, house: null });
const chart = (points: Point[], timeKnown: boolean): Chart => ({
	input: { jdUT: 0, lat: 0, lon: 0, timeKnown, settings: DEFAULT_SETTINGS },
	points, cusps: null, houseSystemUsed: null, aspects: [],
	elements: { fire: [], earth: [], air: [], water: [] }, modes: { cardinal: [], fixed: [], mutable: [] },
	moonUncertain: !timeKnown
});
const firstSentence = (t: string) => t.split(/(?<=[.!?])\s/)[0];

describe('placementText', () => {
	it('returns the Sun in Gemini text', () => expect(placementText(texts, 'sun', 2)).toBe(signs.sun[2]));
	it('has nothing for Fortune', () => expect(placementText(texts, 'fortune', 0)).toBeNull());
	it('has nothing for MC', () => expect(placementText(texts, 'mc', 0)).toBeNull());
});

describe('chartSummary', () => {
	it('joins the first sentences of Sun, Moon and Rising', () => {
		const s = chartSummary(texts, chart([pt('sun', 2), pt('moon', 10), pt('asc', 6)], true));
		expect(s).toBe([signs.sun[2], signs.moon[10], signs.asc[6]].map(firstSentence).join(' '));
	});

	it('leaves out Rising when the birth time is unknown', () => {
		const s = chartSummary(texts, chart([pt('sun', 2), pt('moon', 10)], false));
		expect(s).toBe([signs.sun[2], signs.moon[10]].map(firstSentence).join(' '));
	});
});
