import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import { FIX_DATE, FIX_META } from '$lib/i18n/__fixtures__/inputs';
import en from '$lib/i18n/messages/en';
import type { VedicPoint } from '$lib/vedic/types';
import { basisWords, readingFilename, readingText } from './plainText';
import type { Reading } from './types';

let chart: Chart;
let reading: Reading;

beforeAll(async () => {
	await initEphemeris();
	chart = buildChart({ jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, timeKnown: true, settings: DEFAULT_SETTINGS });
	const a = chart.aspects[0];
	reading = {
		sections: [
			{
				heading: 'Strong outside, sensitive inside',
				basis: [{ body: a.a, owner: 'none', aspect: a.type, other: a.b }, { body: 'sun', owner: 'none', aspect: 'none', other: 'none' }],
				paragraphs: ['First.', 'Second.'],
				strengths: ['Steady'],
				watchOut: ['Hiding hurt']
			},
			{ heading: 'A builder', basis: [{ body: 'sun', owner: 'none', aspect: 'opposition', other: 'sun' }], paragraphs: ['Third.'], strengths: [], watchOut: [] }
		],
		summary: 'All of it.'
	};
});

describe('readingText', () => {
	it('lays out the title, sections, basis in words, lists, summary and disclaimer', () => {
		const t = readingText(reading, { mode: 'single', chart }, 'Your reading · Personality', en);
		expect(t.startsWith('Your reading · Personality\n\nStrong outside, sensitive inside\n')).toBe(true);
		for (const part of ['A builder', 'First.', 'Third.', 'orb ', 'Sun in Gemini', 'house ', 'Strengths', '- Steady', 'Watch out for', '- Hiding hurt', 'In one paragraph', 'All of it.', en.reading.disclaimer]) {
			expect(t, part).toContain(part);
		}
	});

	it('leaves out a basis it cannot find, without an empty line', () => {
		const t = readingText(reading, { mode: 'single', chart }, 'T', en);
		expect(t).not.toMatch(/\n\n\n/);
		expect(t).toContain('A builder\n\nThird.');
	});
});

describe('readingFilename', () => {
	it('names the file by topic, with no birth data', () => {
		expect(readingFilename('single', 'love')).toBe('natal-reading-love.txt');
		expect(readingFilename('pair', 'love')).toBe('natal-pair-reading-love.txt');
		expect(readingFilename('pair', 'friendship')).not.toMatch(/\d/);
		expect(readingFilename('vedic', 'work')).toBe('vedic-reading-work.txt');
		expect(readingFilename('city', 'love', 'Lisbon')).toBe('city-reading-lisbon-love.txt');
		expect(readingFilename('city', 'love', 'São Paulo')).toBe('city-reading-sao-paulo-love.txt');
		expect(readingFilename('city', 'career', 'Йошкар-Ола')).toBe('city-reading-career.txt');
		expect(readingFilename('city', 'home', '')).toBe('city-reading-home.txt');
	});
});

describe('readingText for a pair', () => {
	it('names the two people by their Sun signs, never A and B', async () => {
		const { pairFixture } = await import('$lib/astro/__fixtures__/pair');
		const { findCrossAspects } = await import('$lib/astro/synastry');
		const { pairLabels } = await import('$lib/content/pair');
		const { pairA, pairB } = await pairFixture();
		const cross = findCrossAspects(pairA, pairB);
		const x = cross[0];
		const r: Reading = {
			sections: [{ heading: 'Together', basis: [{ body: x.a, owner: 'none', aspect: x.type, other: x.b }, { body: 'moon', owner: 'B', aspect: 'none', other: 'none' }], paragraphs: ['P.'], strengths: [], watchOut: [] }],
			summary: 'S.'
		};
		const names = pairLabels(pairA, pairB, en);
		const t = readingText(r, { mode: 'pair', a: pairA, b: pairB, cross }, 'T', en);
		expect(t).toContain(`${names.a} ${en.bodies[x.a]}`);
		expect(t).toContain(`${names.b} ${en.bodies[x.b]}`);
		expect(t).toContain(`${names.b}: `);
		expect(t).not.toMatch(/\b[AB] (Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto|Node|ASC|MC)\b/);
		expect(t).not.toMatch(/(^|\n|· )[AB]: /);
	});
});

describe('basisWords, Vedic', () => {
	/** An invented Moon in Scorpio, Anuradha pada 1, house 4. */
	const moon: VedicPoint = { id: 'moon', lon: 214, retrograde: false, signs: [7], nakshatras: [16], pada: 1, house: 4, navamsa: 3 };

	it('says a placement with its sign, house, nakshatra and pada', () => {
		expect(basisWords({ kind: 'graha', point: moon }, en)).toBe('Moon in Scorpio, house 4, Anuradha pada 1');
		expect(basisWords({ kind: 'graha', point: { ...moon, id: 'rahu', house: null } }, en)).toBe('Rahu in Scorpio, Anuradha pada 1');
		expect(basisWords({ kind: 'graha', point: { ...moon, id: 'lagna', house: 1 } }, en)).toBe('Lagna in Scorpio, house 1, Anuradha pada 1');
	});

	it('leaves out what is not certain', () => {
		expect(basisWords({ kind: 'graha', point: { ...moon, pada: null } }, en)).toBe('Moon in Scorpio, house 4, Anuradha');
		expect(basisWords({ kind: 'graha', point: { ...moon, nakshatras: [16, 17], pada: null } }, en)).toBe('Moon in Scorpio, house 4');
		expect(basisWords({ kind: 'graha', point: { ...moon, signs: [7, 8], nakshatras: [17, 18], pada: null, house: null } }, en)).toBe('Moon');
	});

	it('says a sign aspect and the current period', () => {
		expect(basisWords({ kind: 'drishti', from: 'mars', to: 'moon' }, en)).toBe('Mars aspects Moon');
		expect(basisWords({ kind: 'period', maha: 'ketu', antar: 'moon' }, en)).toBe('Ketu / Moon period');
	});
});
