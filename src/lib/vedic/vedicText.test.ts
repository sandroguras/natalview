import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import type { ExportMeta } from '$lib/export/aiText';
import en from '$lib/i18n/messages/en';
import ru from '$lib/i18n/messages/ru';
import { buildVedicChart } from './chart';
import { currentPeriod, DASHA_YEAR_DAYS } from './dasha';
import { jdToDate } from './dashaView';
import { GRAHA_ORDER, type VedicChart } from './types';
import { buildVedicAiText, VEDIC_TEXT_FILENAME } from './vedicText';

// An invented moment and a made-up place: never anyone's birth data.
const LAT = 38.72;
const LON = -9.13;
const meta: ExportMeta = {
	date: '1992-06-03',
	time: '15:30',
	offsetSeconds: 3600,
	tz: 'Europe/Lisbon',
	placeLabel: 'Lisbon, Portugal',
	lat: LAT,
	lon: LON
};
const NAMES = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];

let known: VedicChart;
let unknown: VedicChart;
const ym = (jd: number) => jdToDate(jd).toISOString().slice(0, 7);

beforeAll(async () => {
	await initEphemeris();
	known = buildVedicChart({ jdUT: julianDayUT(1992, 6, 3, 14.5), lat: LAT, lon: LON, node: 'true', day: null });
	const start = julianDayUT(1992, 6, 3, 0);
	unknown = buildVedicChart({
		jdUT: start + 0.5,
		lat: LAT,
		lon: LON,
		node: 'mean',
		day: { startJd: start, endJd: start + 1 }
	});
});

describe('buildVedicAiText', () => {
	it('gives the prompt and the Vedic settings', () => {
		const text = buildVedicAiText(known, meta, 'personality', en, known.birthJd + 30 * DASHA_YEAR_DAYS);
		expect(text.startsWith(en.vedic.ai.intro[0])).toBe(true);
		expect(text).toContain('Focus: Personality.');
		expect(text).toContain('VEDIC CHART (JYOTISH)');
		expect(text).toContain('VEDIC CHART (JYOTISH)\nBirth time: known\n');
		expect(text).toContain('Settings: sidereal zodiac (Lahiri), Whole Sign houses, true node');
		expect(text).not.toContain(en.vedic.ai.unknownTime);
	});

	it('lists the lagna and all nine grahas with nakshatra and pada, house and navamsa', () => {
		const text = buildVedicAiText(known, meta, 'personality', en, known.birthJd + 30 * DASHA_YEAR_DAYS);
		const lagna = text.split('\n').find((l) => l.startsWith('Lagna '))!;
		expect(lagna).toContain(en.vedic.nakshatras[known.lagna!.nakshatras[0]]);
		expect(lagna).toContain('house 1');
		known.grahas.forEach((g, i) => {
			const line = text.split('\n').find((l) => l.startsWith(NAMES[i] + ' '));
			expect(line, GRAHA_ORDER[i]).toBeDefined();
			expect(line).toContain(`${en.vedic.nakshatras[g.nakshatras[0]]} pada ${g.pada}`);
			expect(line).toContain(`house ${g.house}`);
			expect(line).toContain('navamsa ');
			if (g.retrograde) expect(line).toMatch(/retrograde$/);
		});
	});

	it('gives the current periods with their dates and the mahadashas with their start', () => {
		const now = known.birthJd + 30 * DASHA_YEAR_DAYS;
		const cur = currentPeriod(known.dasha!, now)!;
		const text = buildVedicAiText(known, meta, 'personality', en, now);
		expect(text).toContain(
			`Current mahadasha: ${NAMES[GRAHA_ORDER.indexOf(cur.maha.lord)]}, ${ym(cur.maha.startJd)} to ${ym(cur.maha.endJd)}`
		);
		expect(text).toContain(
			`Current antardasha: ${NAMES[GRAHA_ORDER.indexOf(cur.antar.lord)]}, ${ym(cur.antar.startJd)} to ${ym(cur.antar.endJd)}`
		);
		for (const maha of known.dasha!) expect(text).toContain(`from ${ym(maha.startJd)}`);
	});

	it('says why there are no periods when the birth time is unknown', () => {
		const text = buildVedicAiText(
			unknown,
			{ ...meta, time: null },
			'love',
			en,
			unknown.birthJd + 30 * DASHA_YEAR_DAYS
		);
		expect(text).toContain('VEDIC CHART (JYOTISH)\nBirth time: unknown\n');
		expect(text).toContain(en.vedic.ai.unknownTime);
		expect(text).toContain('Not calculated: the periods need the birth time');
		expect(text).not.toContain('Current mahadasha');
		expect(text).not.toContain('Mahadashas');
		expect(text).not.toContain('navamsa ');
		for (const n of NAMES) expect(text).toMatch(new RegExp(`^${n} `, 'm'));
	});

	it('writes the prompt in the visitor language, the chart in English', () => {
		const text = buildVedicAiText(known, meta, 'personality', ru, known.birthJd + 30 * DASHA_YEAR_DAYS);
		expect(text.startsWith(ru.vedic.ai.intro[0])).toBe(true);
		expect(text).toContain(ru.ai.answerIn);
		expect(text).toContain('VEDIC CHART (JYOTISH)');
		expect(text).toMatch(/^Saturn /m);
	});
});

describe('birth details', () => {
	it('are in neither the text nor the file name', () => {
		const now = known.birthJd + 30 * DASHA_YEAR_DAYS;
		for (const text of [
			buildVedicAiText(known, meta, 'personality', en, now),
			buildVedicAiText(unknown, { ...meta, time: null }, 'personality', en, now)
		])
			expect(text).not.toMatch(/Born|1992-06-03|15:30|Lisbon|Portugal|UTC/);
		expect(VEDIC_TEXT_FILENAME).toBe('vedic-chart.txt');
	});
});
