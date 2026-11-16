import { describe, expect, it } from 'vitest';
import { GRAHA_ORDER, type VedicChart, type VedicPoint } from './types';
import { vedicSummary } from './summary';
import type { VedicTexts } from './tips';

/** Made-up texts: each one names its body and sign, and has a second sentence that must be left out. */
const sign = (body: string) => Array.from({ length: 12 }, (_, i) => `${body} in sign ${i}. More about it.`);
const texts = { signs: { lagna: sign('Rising'), moon: sign('Moon'), sun: sign('Sun') }, houses: {}, dignity: {} } as unknown as VedicTexts;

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

const files = import.meta.glob<VedicTexts>('./texts/*.json', { eager: true, import: 'default' });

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

	it('reads the Vedic texts, not the Western ones', () => {
		const en = files['./texts/en.json'];
		expect(vedicSummary(en, chart({ lagna: 0, moon: [1], sun: [2] }))).toBe(
			[en.signs.lagna[0], en.signs.moon[1], en.signs.sun[2]].map((t) => t.split(/(?<=[.!?])\s/)[0]).join(' ')
		);
	});

	it('cuts Chinese and Japanese texts at their own full stop, and joins them without a space', () => {
		const zh = files['./texts/zh.json'];
		const s = vedicSummary(zh, chart({ lagna: null, timeKnown: false, moon: [3], sun: [4] }));
		expect(s).toBe(`${zh.signs.moon[3].split('。')[0]}。${zh.signs.sun[4].split('。')[0]}。`);
	});
});
