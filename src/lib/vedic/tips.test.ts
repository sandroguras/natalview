import { describe, expect, it } from 'vitest';
import type { MeaningTexts } from '$lib/content/meanings';
import type { PlacementTexts } from '$lib/content/placements';
import type { VedicPoint } from './types';
import { vedicTipTexts } from './tips';

/** Made-up texts: each one names its body and its sign or house. */
const twelve = (what: string) => Array.from({ length: 12 }, (_, i) => `${what} ${i}`);
const BODIES = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'node', 'asc'] as const;
const texts: PlacementTexts = { signs: Object.fromEntries(BODIES.map((b) => [b, twelve(`${b} sign`)])) };
const meanings = {
	houses: Object.fromEntries(BODIES.filter((b) => b !== 'asc').map((b) => [b, twelve(`${b} house`)])),
	aspectTypes: {},
	pairs: {}
} as unknown as MeaningTexts;

const point = (id: VedicPoint['id'], signs: number[], house: number | null): VedicPoint => ({
	id, lon: signs[0] * 30 + 10, retrograde: false, signs, nakshatras: [0], pada: 1, house, navamsa: null
});

describe('vedicTipTexts', () => {
	it("gives a planet its own sign and house texts, in the sidereal sign it's in", () => {
		expect(vedicTipTexts(texts, meanings, point('moon', [4], 2))).toEqual({ sign: 'moon sign 4', house: 'moon house 1' });
	});

	it("gives the lagna the rising sign's text and no house text", () => {
		expect(vedicTipTexts(texts, meanings, point('lagna', [3], 1))).toEqual({ sign: 'asc sign 3', house: null });
	});

	it("gives Rahu the North Node's texts, and Ketu none", () => {
		expect(vedicTipTexts(texts, meanings, point('rahu', [0], 10))).toEqual({ sign: 'node sign 0', house: 'node house 9' });
		expect(vedicTipTexts(texts, meanings, point('ketu', [6], 4))).toBeNull();
	});

	it('gives no sign text when the sign is not certain, and keeps the house text', () => {
		expect(vedicTipTexts(texts, meanings, point('moon', [4, 5], 1))).toEqual({ sign: null, house: 'moon house 0' });
	});

	it('gives only the sign text before the house texts have loaded, or with no houses', () => {
		expect(vedicTipTexts(texts, null, point('sun', [1], 11))).toEqual({ sign: 'sun sign 1', house: null });
		expect(vedicTipTexts(texts, meanings, point('sun', [1], null))).toEqual({ sign: 'sun sign 1', house: null });
	});

	it('is null when there is nothing to say', () => {
		expect(vedicTipTexts(texts, null, point('moon', [4, 5], 1))).toBeNull();
	});
});
