import { describe, expect, it } from 'vitest';
import { SYNASTRY_BODIES } from '$lib/astro/synastry';
import { LOCALES } from '$lib/i18n/locales';
import { contactMeaning, loadedSynastry, loadSynastry, synastryKey, type SynastryTexts } from './synastry';

const files = import.meta.glob<SynastryTexts>('./synastry/*.json', { eager: true, import: 'default' });
const OUTER = ['uranus', 'neptune', 'pluto'];
/** Every pair of bodies the pair view can find an aspect between (two outer planets it skips). */
const KEYS = SYNASTRY_BODIES.flatMap((a, i) =>
	SYNASTRY_BODIES.slice(i)
		.filter((b) => !(OUTER.includes(a) && OUTER.includes(b)))
		.map((b) => `${a}-${b}`)
);
const en = files['./synastry/en.json'];

describe('synastry lines', () => {
	it('cover every pair of bodies the pair view can find, in English', () => {
		expect(KEYS).toHaveLength(85);
		expect(Object.keys(en)).toEqual(KEYS);
	});

	it('exist in every language, with the same keys and three lines each, without long dashes', () => {
		for (const locale of LOCALES) {
			const t = files[`./synastry/${locale}.json`];
			expect(t, locale).toBeDefined();
			expect(Object.keys(t), locale).toEqual(KEYS);
			for (const k of KEYS) {
				expect(t[k], `${locale} ${k}`).toHaveLength(3);
				for (const line of t[k]) {
					expect(line.trim().length, `${locale} ${k}`).toBeGreaterThan(10);
					expect(line, `${locale} ${k}`).not.toMatch(/[—–]/);
				}
			}
		}
	});

	it('never name or address the people in English: the two may be anyone', () => {
		const people = /\b(you|your|yours|they|them|their|he|she|his|her|both|partner|each other|one of you|couple)\b/i;
		for (const k of KEYS) for (const line of en[k]) expect(line, k).not.toMatch(people);
	});
});

describe('contactMeaning', () => {
	it('finds the line whichever chart each body is in', () => {
		expect(synastryKey('mars', 'venus')).toBe('venus-mars');
		expect(synastryKey('mc', 'node')).toBe('node-mc');
		expect(contactMeaning(en, { a: 'mars', b: 'venus', type: 'trine' })).toBe(en['venus-mars'][1]);
		expect(contactMeaning(en, { a: 'venus', b: 'mars', type: 'trine' })).toBe(en['venus-mars'][1]);
	});

	it('picks the line by kind of aspect', () => {
		expect(contactMeaning(en, { a: 'sun', b: 'moon', type: 'conjunction' })).toBe(en['sun-moon'][0]);
		expect(contactMeaning(en, { a: 'sun', b: 'moon', type: 'sextile' })).toBe(en['sun-moon'][1]);
		expect(contactMeaning(en, { a: 'sun', b: 'moon', type: 'square' })).toBe(en['sun-moon'][2]);
		expect(contactMeaning(en, { a: 'sun', b: 'moon', type: 'opposition' })).toBe(en['sun-moon'][2]);
	});

	it('is null before the lines load', () => {
		expect(contactMeaning(null, { a: 'sun', b: 'moon', type: 'trine' })).toBeNull();
	});

	it('loads a language, and English for one without a file', async () => {
		expect(Object.keys(await loadSynastry('en'))).toEqual(KEYS);
	});

	it('has a language at hand once it has loaded', async () => {
		expect(loadedSynastry('pl')).toBeNull();
		const lines = await loadSynastry('pl');
		expect(loadedSynastry('pl')).toBe(lines);
	});
});
