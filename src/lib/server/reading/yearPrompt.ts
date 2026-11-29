// The prompt for one month of "Your 2027": the month's transits over the natal chart. English for the model; the
// chapter comes back in the visitor's language. The month is named, but never a day or a date: the page prints each
// transit's exact dates itself, from its own calculation, so the text can never get a date wrong.
import { BODY_NAMES_EN as BODY } from '$lib/astro/glyphs';
import { where } from '$lib/export/aiText';
import { YEAR, type ReadingRequest, type YearPayload } from '$lib/reading/types';
import {
	RULE_COMPLETE, RULE_NO_ADVICE, RULE_NO_GENDER, RULE_NO_LONG_DASHES, RULE_PLAIN, RULE_REFLECTION,
	languageLine, natalChartText, type Prompt
} from './prompt';
import { SKY_READING_SCHEMA } from './schema';

export type YearRequest = Extract<ReadingRequest, { mode: 'year' }>;

/** The year's chapters are the paid product: written by a stronger model than the free readings. */
export const YEAR_MODEL = 'claude-sonnet-5-5';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (m: number) => `${MONTHS[m - 1]} ${YEAR}`;

function rules(req: YearRequest): string[] {
	return [
		`You are a thoughtful, experienced astrologer writing one chapter of a year-ahead reading for ${YEAR}, month by month, for a website: this chapter is ${monthName(req.year.month)}, read from the transits to the reader's own birth chart. The reader has no astrology background.`,
		'',
		languageLine(req.locale),
		'',
		'Rules:',
		RULE_REFLECTION,
		RULE_NO_ADVICE,
		RULE_NO_GENDER,
		'- Base every point on the data below. In each section\'s "basis", list what it rests on, using only what appears in the data: a natal placement has "owner" "none" and "aspect" and "other" "none"; a planet of the month (including the New or Full Moon\'s Moon) has "owner" "sky" and "aspect" and "other" "none"; a transit has "owner" "sky", "body" the transiting planet, "aspect" its aspect and "other" the natal point. Never write degrees, minutes or orbs.',
		`- Name the month ("${MONTHS[req.year.month - 1]}") and speak of early, middle or late in the month at most. Never write a day number or a date: the page shows every transit's exact dates right above your text.`,
		'- Lead with what is new this month: transits that begin, are exact or end in it, the tightest first. Then the ones that carry on as background. Use the New Moon, the Full Moon and the planets of the month as the month\'s rhythm and colour, never as the headline when a slow transit is active.',
		'- When no slow transit is in orb, say plainly that it is a quieter month for the long themes and let the lunations and the planets of the month carry the chapter.',
		'- Transits are weather, not fate: describe pressures and openings and how to work with them, never certain events.',
		'- 3 or 4 sections and a closing summary, about 350 to 500 words in all. In languages that need more words or characters, aim for the same reading time.',
		'- Each section has a plain-language heading of a few words (not just a planet\'s name) and 1 to 3 short paragraphs. Add short "strengths" and "watchOut" lists (2 or 3 items) to at most one section; leave them empty elsewhere.',
		'- The summary is one or two sentences: the month in a nutshell, something the reader can remember.',
		RULE_COMPLETE,
		RULE_PLAIN,
		RULE_NO_LONG_DASHES
	];
}

function monthText(y: YearPayload, timeKnown: boolean): string {
	const out = [`The month: ${monthName(y.month)}`, '', 'PLANETS IN THE MIDDLE OF THE MONTH'];
	for (const t of y.transits) {
		out.push([`${BODY[t.id]} ${where(t.lon)}`, timeKnown && t.house !== null ? `in natal house ${t.house}` : '', t.retrograde ? 'retrograde' : ''].filter(Boolean).join(', '));
	}
	out.push('', 'SLOW TRANSITS IN ORB THIS MONTH (slow planet to natal point; tightest orb in the month)');
	if (!y.contacts.length) out.push('none: a quiet month for the long themes');
	for (const c of y.contacts) {
		const when = [c.begins ? 'begins this month' : '', c.exact ? 'exact this month' : '', c.ends ? 'ends this month' : ''].filter(Boolean);
		out.push(`${BODY[c.transit]} ${c.type} ${BODY[c.natal]} (${c.orb.toFixed(2)}°, ${c.applying ? 'applying' : 'separating'}; ${when.length ? when.join(', ') : 'carries on through the month'})`);
	}
	const lunation = (name: string, l: YearPayload['newMoon']) =>
		l ? `${name}: ${where(l.lon)}${timeKnown && l.house !== null ? `, in natal house ${l.house}` : ''}` : `${name}: none this month`;
	out.push('', 'LUNATIONS', lunation('New Moon', y.newMoon), lunation('Full Moon', y.fullMoon));
	return out.join('\n');
}

export function buildYearPrompt(req: YearRequest): Prompt {
	const unknown = req.chart.timeKnown
		? []
		: ["The birth time is unknown: do not use houses, the Ascendant or the MC, and treat the natal Moon's sign as approximate."];
	const system = [...rules(req), ...unknown].join('\n');
	return { system, user: `${natalChartText(req.chart)}\n\n${monthText(req.year, req.chart.timeKnown)}`, schema: SKY_READING_SCHEMA, model: YEAR_MODEL };
}
