import { describe, expect, it } from 'vitest';
import { LOCALES } from '$lib/i18n/locales';
import en from './texts/en.json';
import type { VedicPoint } from './types';
import { GRAHA_ORDER } from './types';
import { dignityOf, vedicTipTexts, type VedicTexts } from './tips';

const FORBIDDEN = /\b(death|die|dies|dying|illness|disease|disaster|divorce|bankrupt|guarantee[ds]?|will (?:never|always))\b/i;
const PLANETS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
const POINTS = ['lagna', ...GRAHA_ORDER];
const files = import.meta.glob<VedicTexts>('./texts/*.json', { eager: true, import: 'default' });
const texts = en as VedicTexts;
const english = [...Object.values(texts.signs).flat(), ...Object.values(texts.houses).flat()];

describe('texts/en.json', () => {
	it('has 12 sign texts for the lagna and each graha, and 12 house texts for each graha', () => {
		expect(Object.keys(texts.signs).sort()).toEqual([...POINTS].sort());
		expect(Object.keys(texts.houses).sort()).toEqual([...GRAHA_ORDER].sort());
		for (const t of [...Object.values(texts.signs), ...Object.values(texts.houses)]) expect(t).toHaveLength(12);
	});

	it('has a strength line for each of the seven planets', () => {
		for (const d of ['exalted', 'own', 'debilitated'] as const) expect(Object.keys(texts.dignity[d]).sort()).toEqual([...PLANETS].sort());
	});

	it('keeps every text between 20 and 200 characters, without fatalistic or medical wording', () => {
		for (const t of english) {
			expect(t.trim().length, t).toBeGreaterThan(20);
			expect(t.length, t).toBeLessThanOrEqual(200);
			expect(t, t).not.toMatch(FORBIDDEN);
		}
	});
});

describe('every language', () => {
	it('has a file', () => expect(Object.keys(files).map((f) => f.slice(8, -5)).sort()).toEqual([...LOCALES].sort()));

	for (const [file, t] of Object.entries(files)) {
		it(`${file} has the same texts as English, translated, without long dashes`, () => {
			expect(Object.keys(t.signs).sort()).toEqual(Object.keys(texts.signs).sort());
			expect(Object.keys(t.houses).sort()).toEqual(Object.keys(texts.houses).sort());
			for (const k of POINTS) expect(t.signs[k as never], k).toHaveLength(12);
			for (const k of GRAHA_ORDER) expect(t.houses[k], k).toHaveLength(12);
			for (const d of ['exalted', 'own', 'debilitated'] as const) expect(Object.keys(t.dignity[d]).sort()).toEqual([...PLANETS].sort());
			const all = [...Object.values(t.signs).flat(), ...Object.values(t.houses).flat(), ...Object.values(t.dignity).flatMap(Object.values)];
			for (const s of all) {
				expect(s.trim().length, s).toBeGreaterThan(10);
				expect(s, s).not.toMatch(/[—–]/);
				if (!file.endsWith('/en.json')) expect(english, s).not.toContain(s);
			}
		});
	}
});

describe('dignityOf', () => {
	it('knows each planet’s signs of strength and weakness', () => {
		expect(dignityOf('sun', 0)).toBe('exalted');
		expect(dignityOf('sun', 6)).toBe('debilitated');
		expect(dignityOf('moon', 3)).toBe('own');
		expect(dignityOf('mars', 7)).toBe('own');
		expect(dignityOf('mars', 9)).toBe('exalted');
		expect(dignityOf('mars', 3)).toBe('debilitated');
		expect(dignityOf('saturn', 10)).toBe('own');
		expect(dignityOf('venus', 5)).toBe('debilitated');
		expect(dignityOf('jupiter', 2)).toBeNull();
	});

	it('reads Mercury in Virgo as exalted, and has none for Rahu, Ketu or the lagna', () => {
		expect(dignityOf('mercury', 5)).toBe('exalted');
		expect(dignityOf('mercury', 11)).toBe('debilitated');
		for (const id of ['rahu', 'ketu', 'lagna'] as const) for (let s = 0; s < 12; s++) expect(dignityOf(id, s)).toBeNull();
	});
});

const point = (id: VedicPoint['id'], signs: number[], house: number | null): VedicPoint => ({
	id, lon: signs[0] * 30 + 10, retrograde: false, signs, nakshatras: [0], pada: 1, house, navamsa: null
});

describe('vedicTipTexts', () => {
	it('gives a planet its sign text and its house text', () => {
		expect(vedicTipTexts(texts, point('moon', [4], 2))).toEqual({ sign: texts.signs.moon[4], house: texts.houses.moon[1] });
	});

	it('adds the strength line after the sign text', () => {
		expect(vedicTipTexts(texts, point('venus', [1], 12))!.sign).toBe(`${texts.signs.venus[1]} ${texts.dignity.own.venus}`);
		expect(vedicTipTexts(texts, point('sun', [6], 1))!.sign).toBe(`${texts.signs.sun[6]} ${texts.dignity.debilitated.sun}`);
	});

	it('puts no space before the strength line after a Chinese or Japanese full stop', () => {
		const cjk = { ...texts, signs: { ...texts.signs, venus: Array(12).fill('金星。') }, dignity: { ...texts.dignity, own: { ...texts.dignity.own, venus: '主管。' } } };
		expect(vedicTipTexts(cjk, point('venus', [1], 12))!.sign).toBe('金星。主管。');
	});

	it('gives the lagna its sign text and no house text', () => {
		expect(vedicTipTexts(texts, point('lagna', [3], 1))).toEqual({ sign: texts.signs.lagna[3], house: null });
	});

	it('gives Rahu and Ketu their own texts', () => {
		expect(vedicTipTexts(texts, point('rahu', [8], 7))).toEqual({ sign: texts.signs.rahu[8], house: texts.houses.rahu[6] });
		expect(vedicTipTexts(texts, point('ketu', [2], 1))).toEqual({ sign: texts.signs.ketu[2], house: texts.houses.ketu[0] });
	});

	it('gives no sign text when the sign is not certain, and keeps the house text', () => {
		expect(vedicTipTexts(texts, point('moon', [4, 5], 1))).toEqual({ sign: null, house: texts.houses.moon[0] });
	});

	it('leaves out the house text when asked, or with no houses', () => {
		expect(vedicTipTexts(texts, point('moon', [4], 1), true)).toEqual({ sign: texts.signs.moon[4], house: null });
		expect(vedicTipTexts(texts, point('sun', [1], null))).toEqual({ sign: texts.signs.sun[1], house: null });
	});

	it('is null when there is nothing to say', () => {
		expect(vedicTipTexts(texts, point('moon', [4, 5], 1), true)).toBeNull();
	});
});
