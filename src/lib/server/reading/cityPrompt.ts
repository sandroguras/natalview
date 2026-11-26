// The prompt for a city reading: what one city of the astrocartography map may bring the reader, from their planet
// lines near it, tied to their birth chart. English for the model; the reading comes back in the visitor's language.
// The city is only its name, its country and the lines' distances: never the birth place, date or a name.
import { BODY_NAMES_EN as BODY } from '$lib/astro/glyphs';
import type { LineKind } from '$lib/astro/lines';
import { HARD, THEMES, type LineKey, type ThemeKey } from '$lib/map/places';
import type { CityPayload, ReadingRequest } from '$lib/reading/types';
import {
	RULE_COMPLETE, RULE_NO_ADVICE, RULE_NO_GENDER, RULE_NO_LONG_DASHES, RULE_PLAIN, RULE_REFLECTION, RULE_SUMMARY,
	languageLine, natalChartText, type Prompt
} from './prompt';
import { CITY_READING_SCHEMA } from './schema';

export type CityRequest = Extract<ReadingRequest, { mode: 'city' }>;

const FOCUS: Record<ThemeKey, string> = {
	overall: 'what this city may bring the reader overall: the main themes of the lines near it',
	love: 'love and partnership in this city: meeting people, closeness, what relationships may be like here',
	career: 'work and public life in this city: career, recognition, direction',
	home: 'home and belonging in this city: roots, family, feeling settled and at peace',
	luck: 'luck and growth in this city: opportunities, generosity, things opening up',
	creative: 'creativity in this city: inspiration, art, imagination, self-expression'
};

const ANGLE: Record<LineKind, string> = { asc: 'rising (AS)', dsc: 'setting (DS)', mc: 'overhead (MC)', ic: 'underfoot (IC)' };

function rules(req: CityRequest): string[] {
	return [
		'You are a thoughtful, experienced astrologer writing an astrocartography reading of one city for a website: what living in or spending time in this city may bring the reader, from the reader\'s planet lines that run near it and their birth chart. The reader has no astrology background.',
		'',
		languageLine(req.locale),
		'',
		'Rules:',
		RULE_REFLECTION,
		RULE_NO_ADVICE,
		RULE_NO_GENDER,
		'- Base every point on the lines near the city and the natal chart below. In each section\'s "basis", list the natal placements of the planets the section is about: "body" the planet, and "owner", "aspect" and "other" all "none". Never write degrees or orbs in the text: the page shows them.',
		'- Explain each line in plain words: what that planet brings, through its angle (rising: how the reader comes across and feels in themselves there; setting: partners and close bonds; overhead: work, reputation and public life; underfoot: home, roots and private life), and how strongly at its distance (within about 300 km clearly felt, the closer the stronger; further out a softer background).',
		'- Tie each line to the reader\'s own natal placement of that planet, its sign, house and main aspects: the city brings that part of their chart forward. This is what makes the reading theirs.',
		'- Lead with the lines that matter most for the focus; mention the others briefly. A hard line (Mars, Saturn or Pluto rising or setting) is a challenge to work with, never a curse.',
		'- Name the city as the reader\'s language does. You may touch on its general character where it fits the lines, but never invent facts about it, its costs or its safety, and never tell the reader to move, travel or stay away: this is for reflection.',
		'- 3 or 4 sections and a closing summary, about 350 to 500 words in all. In languages that need more words or characters, aim for the same reading time.',
		'- Each section has a plain-language heading of a few words, 1 to 3 short paragraphs, and, where it fits, short "strengths" and "watchOut" lists (at most twice in the reading; otherwise empty lists).',
		RULE_SUMMARY,
		RULE_COMPLETE,
		RULE_PLAIN,
		RULE_NO_LONG_DASHES
	];
}

const countryName = (code: string): string => {
	try {
		return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
	} catch {
		return code;
	}
};

/** The city and the reader's lines near it, as the model reads them. */
export function cityText(city: CityPayload, topic: ThemeKey): string {
	const weights = THEMES[topic];
	const out = ['THE CITY', city.country ? `${city.name}, ${countryName(city.country)}` : `${city.name},`, '', 'LINES NEAR THE CITY (the reader\'s planet lines; distance from the city, and which side)'];
	if (!city.lines.length) out.push('none within 700 km: the city is quiet in this chart');
	for (const l of city.lines) {
		const key = `${l.planet}-${l.kind}` as LineKey;
		const notes = [weights[key] ? 'counts for the focus' : '', HARD.includes(key) ? 'a hard line' : ''].filter(Boolean);
		const where = l.km < 15 ? 'runs right through the city' : `${l.km} km ${l.side}`;
		out.push(`- ${BODY[l.planet]} ${ANGLE[l.kind]}: ${where}${notes.length ? ` (${notes.join(', ')})` : ''}`);
	}
	return out.join('\n');
}

export function buildCityPrompt(req: CityRequest): Prompt {
	const unknown = req.chart.timeKnown ? [] : ["The birth time is unknown: do not use houses, and treat the lines as approximate."];
	const system = [...rules(req), '', `Focus: ${FOCUS[req.topic]}.`, ...unknown].join('\n');
	return { system, user: `${natalChartText(req.chart)}\n\n${cityText(req.city, req.topic)}`, schema: CITY_READING_SCHEMA };
}
