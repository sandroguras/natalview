import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import { FIX_DATE, FIX_META } from '$lib/i18n/__fixtures__/inputs';
import en from '$lib/i18n/messages/en';
import { readingFilename, readingText } from './plainText';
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
	});
});
