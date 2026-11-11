import { describe, expect, it } from 'vitest';
import type { PlacementTexts } from '$lib/content/placements';
import { GRAHA_ORDER, type VedicChart, type VedicPoint } from './types';
import { vedicSummary } from './summary';

/** Made-up texts: each one names its body and sign, and has a second sentence that must be left out. */
const sign = (body: string) => Array.from({ length: 12 }, (_, i) => `${body} in sign ${i}. More about it.`);
const texts: PlacementTexts = { signs: { asc: sign('Rising'), moon: sign('Moon'), sun: sign('Sun') } };

const point = (id: VedicPoint['id'], signs: number[]): VedicPoint => ({
	id, lon: signs[0] * 30 + 10, retrograde: false, signs, nakshatras: [0], pada: 1, house: null, navamsa: null
});

/** A synthetic chart: only the signs matter here. */
function chart({ lagna = 4 as number | null, moon = [7], sun = [10], timeKnown = true } = {}): VedicChart {
	return {
		timeKnown, node: 'mean',
		lagna: lagna === null ? null : point('lagna', [lagna]),
		grahas: GRAHA_ORDER.map((id) => point(id, id === 'moon' ? moon : id === 'sun' ? sun : [0])),
		houseBase: timeKnown ? 'lagna' : 'moon', firstSign: timeKnown ? lagna : moon[0],
		navamsaLagna: null, dasha: null, birthJd: 0, drishti: []
	};
}

describe('vedicSummary', () => {
	it('gives the first sentences in the order lagna, Moon, Sun, each in its sidereal sign', () => {
		expect(vedicSummary(texts, chart())).toBe('Rising in sign 4. Moon in sign 7. Sun in sign 10.');
	});

	it('drops the lagna when the birth time is unknown', () => {
		expect(vedicSummary(texts, chart({ lagna: null, timeKnown: false }))).toBe('Moon in sign 7. Sun in sign 10.');
	});

	it('skips a Moon that may be in either of two signs that day', () => {
		expect(vedicSummary(texts, chart({ lagna: null, timeKnown: false, moon: [7, 8] }))).toBe('Sun in sign 10.');
	});
});
