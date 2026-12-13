import { describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import { DEFAULT_SETTINGS, type Chart, type Point } from '$lib/astro/types';
import { AI_TEXT_FILENAME, buildAiText, type ExportMeta } from './aiText';

const pt = (id: Point['id'], lon: number, house: number | null, speed = 1): Point => ({
	id,
	lon,
	speed,
	retrograde: speed < 0,
	sign: Math.floor(lon / 30),
	house
});
const full: Chart = {
	input: { jdUT: 0, lat: 38.7167, lon: -9.1333, timeKnown: true, settings: DEFAULT_SETTINGS },
	points: [
		pt('sun', 72.4, 9),
		pt('moon', 313.7, 5),
		pt('saturn', 268.6, 3, -0.03),
		pt('asc', 183.1, 1, 0),
		pt('mc', 95.4, 10, 0)
	],
	cusps: [183.1, 211, 241, 275.4, 309, 341, 3.1, 31, 61, 95.4, 129, 161],
	houseSystemUsed: 'placidus',
	aspects: [{ a: 'sun', b: 'moon', type: 'trine', orb: 1.3, applying: false }],
	elements: { fire: [], earth: [], air: [], water: [] },
	modes: { cardinal: [], fixed: [], mutable: [] },
	moonUncertain: false
};
const meta: ExportMeta = {
	date: '1992-06-03',
	time: '07:40',
	offsetSeconds: 3600,
	tz: 'Europe/Lisbon',
	placeLabel: 'Lisbon, Portugal',
	lat: 38.7167,
	lon: -9.1333
};

const unknownTime: Chart = {
	...full,
	input: { ...full.input, timeKnown: false },
	points: full.points.filter((p) => p.id !== 'asc' && p.id !== 'mc').map((p) => ({ ...p, house: null })),
	cusps: null,
	houseSystemUsed: null,
	moonUncertain: true
};

describe('buildAiText', () => {
	const text = buildAiText(full, meta, 'love', en);

	it('starts with the prompt', () =>
		expect(text.startsWith('You are a thoughtful, experienced astrologer.')).toBe(true));
	it('states the chosen topic', () => expect(text).toContain('Focus: Love & relationships.'));
	it('lists positions with sign and house', () => expect(text).toMatch(/^Sun\s+12°24' Gemini\s+house 9$/m));
	it('marks retrograde bodies', () => expect(text).toMatch(/^Saturn\s+28°36' Sagittarius\s+house 3\s+retrograde$/m));
	it('lists the angles on one line', () => expect(text).toContain("ASC 3°06' Libra | MC 5°24' Cancer"));
	it('lists house cusps', () => expect(text).toContain("HOUSE CUSPS\n1 3°06' Libra | 2 1°00' Scorpio"));
	it('lists aspects with orb and phase', () => expect(text).toContain("Sun trine Moon (1°18', separating)"));
	it('names the settings', () => expect(text).toContain('Settings: tropical zodiac, Placidus houses, mean node'));
	it('says the birth time is known', () => expect(text).toContain('NATAL CHART\nBirth time: known\n'));
	// The file is made to be handed to someone else's AI, and the Incognito tick over the button promises this.
	it('never gives the birth date, time, place or zone', () => {
		for (const t of [text, buildAiText(unknownTime, { ...meta, time: null }, 'love', en)])
			expect(t).not.toMatch(/Born|1992|07:40|Lisbon|Portugal|38\.7|-9\.1|UTC/);
		expect(AI_TEXT_FILENAME).toBe('natal-chart.txt');
	});
	it('does not mention the unknown-time rule', () => expect(text).not.toContain('Birth time is unknown'));

	it('tells the AI to ignore houses when the time is unknown', () => {
		const t = buildAiText(unknownTime, { ...meta, time: null }, 'personality', en);
		expect(t).toContain('Birth time is unknown: ignore houses, the Ascendant and the MC.');
		expect(t).toContain('NATAL CHART\nBirth time: unknown\n');
		expect(t).toContain('Focus: Personality.');
		expect(t).not.toContain('HOUSE CUSPS');
		expect(t).not.toContain('ASC ');
		expect(t).toMatch(/^Sun\s+12°24' Gemini$/m);
	});
});
