// The prompt for a reading of the sky on a chosen day over the natal chart. English for the model; the reading comes
// back in the visitor's language. The day is only ever "today" or "in N days": no calendar date is sent or written.
import { BODY_NAMES_EN as BODY } from '$lib/astro/glyphs';
import { where } from '$lib/export/aiText';
import type { ReadingRequest, SkyPayload, SkyTopic } from '$lib/reading/types';
import {
	RULE_COMPLETE,
	RULE_NO_ADVICE,
	RULE_NO_GENDER,
	RULE_NO_LONG_DASHES,
	RULE_PLAIN,
	RULE_REFLECTION,
	RULE_SUMMARY,
	languageLine,
	natalChartText,
	type Prompt
} from './prompt';
import { skySchemaFor } from './schema';

export type SkyRequest = Extract<ReadingRequest, { mode: 'sky' }>;

const FOCUS: Record<SkyTopic, string> = {
	overall: 'the day as a whole: the main themes the sky brings to the reader now, and how to meet them',
	love: 'love and relationships under this sky: closeness, partners, what to look after',
	work: 'work and purpose under this sky: decisions, effort, direction'
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** "today", "in 40 days", "12 days ago". */
export function dayText(days: number): string {
	if (days === 0) return 'today';
	return days > 0 ? `in ${plural(days, 'day')}` : `${plural(-days, 'day')} ago`;
}
const monthsText = (n: number) => (n === 0 ? 'under a month' : plural(n, 'month'));

function rules(req: SkyRequest): string[] {
	return [
		"You are a thoughtful, experienced astrologer writing a reading of the sky on one chosen day for a website: how the planets of that day meet the reader's birth chart. The reader has no astrology background.",
		'',
		languageLine(req.locale),
		'',
		'Rules:',
		RULE_REFLECTION,
		RULE_NO_ADVICE,
		RULE_NO_GENDER,
		'- Base every point on the data below. In each section\'s "basis", list what it rests on, using only what appears in the data: a natal placement has "owner" "none" and "aspect" and "other" "none"; a planet of the day has "owner" "sky" and "aspect" and "other" "none"; a transit has "owner" "sky", "body" the transiting planet, "aspect" its aspect and "other" the natal point. Never write degrees, minutes or orbs in the text: the page shows them.',
		'- Speak about the day as the data names it ("today", "in 40 days") and about the transits\' timing in months as given; never invent a calendar date.',
		"- Lead with the active slow transits, the tightest first, then the coming ones, and use the day's Moon and fast planets only as colour for the day itself.",
		'- Transits are weather, not fate: describe pressures and openings and how to work with them, never certain events.',
		'- 4 or 5 sections and a closing summary, about 600 to 800 words in all. In languages that need more words or characters, aim for the same reading time.',
		'- Each section has a plain-language heading of a few words, 2 to 4 short paragraphs, and, where it fits, short "strengths" and "watchOut" lists (at most twice in the reading; otherwise empty lists).',
		RULE_SUMMARY,
		RULE_COMPLETE,
		RULE_PLAIN,
		RULE_NO_LONG_DASHES
	];
}

function skyText(sky: SkyPayload, timeKnown: boolean): string {
	const out = [`The day: ${dayText(sky.daysFromToday)}`, '', 'SKY ON THIS DAY'];
	for (const t of sky.transits) {
		out.push(
			[
				`${BODY[t.id]} ${where(t.lon)}`,
				timeKnown && t.house !== null ? `in natal house ${t.house}` : '',
				t.retrograde ? 'retrograde' : ''
			]
				.filter(Boolean)
				.join(', ')
		);
	}
	out.push('', 'ACTIVE TRANSITS (slow planets to natal points, orb)');
	if (!sky.contacts.length) out.push('none: a quiet stretch');
	for (const c of sky.contacts) {
		const exact =
			c.monthsToExact === null
				? 'no exact pass ahead'
				: c.monthsToExact === 0
					? 'exact within the month'
					: `exact in ${monthsText(c.monthsToExact)}`;
		out.push(
			`${BODY[c.transit]} ${c.type} ${BODY[c.natal]} (${c.orb.toFixed(2)}°, ${c.applying ? 'applying' : 'separating'}; began ${monthsText(c.monthsSinceStart)} ago, ${exact}, ends in ${monthsText(c.monthsToEnd)})`
		);
	}
	if (sky.coming.length) {
		out.push('', 'COMING IN THE NEXT 12 MONTHS');
		for (const c of sky.coming)
			out.push(`${BODY[c.transit]} ${c.type} ${BODY[c.natal]} (starts in ${monthsText(c.monthsToStart)})`);
	}
	return out.join('\n');
}

export function buildSkyPrompt(req: SkyRequest): Prompt {
	const unknown = req.chart.timeKnown
		? []
		: [
				"The birth time is unknown: do not use houses, the Ascendant or the MC, and treat the natal Moon's sign as approximate."
			];
	const system = [...rules(req), '', `Focus: ${FOCUS[req.topic]}.`, ...unknown].join('\n');
	return {
		system,
		user: `${natalChartText(req.chart)}\n\n${skyText(req.sky, req.chart.timeKnown)}`,
		schema: skySchemaFor(req.chart)
	};
}
