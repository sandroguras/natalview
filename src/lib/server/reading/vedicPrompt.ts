// The instructions and the chart data for a Jyotish reading. English for the model, as the Western prompt is; the
// reading comes back in the visitor's language. Everything said about a graha is worked out here from the checked
// payload, and no degree, date, year or age is ever written into it. Server only.
import { BODY_NAMES_EN, SIGN_NAMES_EN as SIGN } from '$lib/astro/glyphs';
import en from '$lib/i18n/messages/en';
import type { ReadingRequest, VedicPayload } from '$lib/reading/types';
import { findDrishti } from '$lib/vedic/drishti';
import { nakshatraOf, navamsaSign, signOf } from '$lib/vedic/nakshatra';
import type { GrahaId } from '$lib/vedic/types';
import {
	languageLine,
	RULE_COMPLETE,
	RULE_LENGTH,
	RULE_NO_ADVICE,
	RULE_NO_GENDER,
	RULE_NO_LONG_DASHES,
	RULE_PLAIN,
	RULE_REFLECTION,
	RULE_SECTIONS,
	RULE_SUMMARY,
	SINGLE_FOCUS,
	type Prompt
} from './prompt';
import { VEDIC_READING_SCHEMA } from './schema';

export type VedicRequest = Extract<ReadingRequest, { mode: 'vedic' }>;
type Graha = VedicPayload['grahas'][number];

const NAME: Record<GrahaId, string> = {
	sun: BODY_NAMES_EN.sun, moon: BODY_NAMES_EN.moon, mars: BODY_NAMES_EN.mars, mercury: BODY_NAMES_EN.mercury,
	jupiter: BODY_NAMES_EN.jupiter, venus: BODY_NAMES_EN.venus, saturn: BODY_NAMES_EN.saturn, rahu: 'Rahu', ketu: 'Ketu'
};
const SANSKRIT: Record<GrahaId, string> = en.vedic.sanskrit;
const NAKSHATRA: readonly string[] = en.vedic.nakshatras;

/** The traditional ruler of each sign, from Aries on: whose sign the Lagna is. */
const SIGN_LORD: GrahaId[] = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'];

/** "Moon (Chandra)"; Rahu and Ketu go by the same name in both. */
const label = (id: GrahaId) => (NAME[id] === SANSKRIT[id] ? NAME[id] : `${NAME[id]} (${SANSKRIT[id]})`);

/** "the Sun" and "the Moon", but just "Mars". */
const called = (id: GrahaId) => (id === 'sun' || id === 'moon' ? `the ${NAME[id]}` : NAME[id]);

/** "A or B" and "A, B or C". */
const orList = (xs: string[]) => (xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

const ordinal = (n: number) => (n === 3 ? '3rd' : `${n}th`);

/** The sign house 1 is counted from, or null when the chart has no houses. */
function firstSign(c: VedicPayload): number | null {
	if (c.houseBase === 'lagna' && c.lagna !== null) return signOf(c.lagna);
	if (c.houseBase === 'moon') return c.grahas.find((g) => g.id === 'moon')!.signs[0];
	return null;
}

/** "Aries, house 9" or "Aries or Taurus, uncertain": a graha with two signs has no house. */
function signAndHouse(g: Graha, first: number | null): string {
	if (g.signs.length > 1) return `${orList(g.signs.map((s) => SIGN[s]))}, uncertain`;
	return first === null ? SIGN[g.signs[0]] : `${SIGN[g.signs[0]]}, house ${((g.signs[0] - first + 12) % 12) + 1}`;
}

/** The nakshatra, with its pada only when it is certain and the birth time is known; otherwise the candidates. */
function nakshatraText(lon: number, nakshatras: number[], timeKnown: boolean): string {
	if (nakshatras.length > 1) return `nakshatra ${orList(nakshatras.map((n) => NAKSHATRA[n]))}, uncertain`;
	return `nakshatra ${NAKSHATRA[nakshatras[0]]}` + (timeKnown ? `, pada ${nakshatraOf(lon).pada}` : '');
}

const years = (n: number) => (n === 0 ? 'less than a year left' : `about ${n} ${n === 1 ? 'year' : 'years'} left`);
const months = (n: number) => (n === 0 ? 'less than a month left' : `about ${n} ${n === 1 ? 'month' : 'months'} left`);

/** Where the reading starts: only with what is certain. */
function opening(c: VedicPayload): string {
	if (c.lagna !== null) {
		return `- Start with the Lagna (the rising sign), the Moon's nakshatra and the Sun, then the strongest themes for the focus${c.dasha ? ', then the current period' : ''}.`;
	}
	const moon = c.grahas.find((g) => g.id === 'moon')!;
	if (moon.signs.length > 1) {
		return "- Start with the Sun, then the Moon, saying plainly that the Moon's sign is uncertain without a birth time; then the strongest themes for the focus.";
	}
	if (moon.nakshatras.length > 1) {
		return "- Start with the Moon's sign and the Sun, then the strongest themes for the focus. Mention the Moon's nakshatra only as a possibility: it is uncertain.";
	}
	return '- Start with the Moon, its nakshatra and the Sun, then the strongest themes for the focus.';
}

function rules(req: VedicRequest): string[] {
	const c = req.chart;
	const hasLagna = c.lagna !== null;
	return [
		'You are a thoughtful, experienced Jyotish (Vedic) astrologer writing a personal reading for a website. The reader has no astrology background.',
		'',
		languageLine(req.locale),
		'',
		'Rules:',
		RULE_REFLECTION,
		RULE_NO_ADVICE,
		RULE_NO_GENDER,
		'- Read the chart the Jyotish way: use the sidereal signs, houses and nakshatras exactly as given in the data, never Western tropical signs, and only the nine grahas (planets) listed there.',
		'- Name each planet by its everyday name and give its Sanskrit name once in brackets, as in the data, for example "the Moon (Chandra)". Rahu and Ketu are the Moon\'s nodes: say so once.',
		'- Explain every Jyotish term you use in a few words, the first time you use it.',
		"- Never write degrees, calendar dates, years or the reader's age, and never work any of them out from the data." +
			(c.dasha ? ' Speak of the current period only with the rounded time left that is given.' : ''),
		'- Base every point on the chart data below. In each section\'s "basis", list what it rests on, using only what appears in the data; "owner" is always "none".',
		`- A placement: "body" is the planet in lower case ("sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu" or "ketu")${hasLagna ? ' or "lagna" for the Lagna' : ''}, and "aspect" and "other" are "none".`,
		'- A sign aspect: "aspect" is "drishti", "body" is the planet that casts it and "other" the planet it falls on; use only the pairs listed under ASPECTS BY SIGN.',
		...(c.dasha ? ['- The current period: "aspect" is "period", "body" is the mahadasha lord and "other" the antardasha lord.'] : []),
		RULE_LENGTH,
		RULE_SECTIONS,
		opening(c),
		RULE_SUMMARY,
		RULE_COMPLETE,
		RULE_PLAIN,
		RULE_NO_LONG_DASHES
	];
}

/** What the reading may not lean on without a birth time. */
function unknownTime(c: VedicPayload): string[] {
	if (c.timeKnown) return [];
	const out = ['The birth time is unknown: there is no Lagna, no navamsa and no current period, so do not use them.'];
	out.push(
		c.houseBase === 'moon'
			? "Houses are counted from the Moon's sign (Chandra lagna): say so once and do not call the first house the Ascendant."
			: 'There are no houses: do not use houses at all; read the signs, nakshatras and sign aspects only.'
	);
	if (c.grahas.some((g) => g.signs.length > 1 || g.nakshatras.length > 1)) {
		out.push('Signs and nakshatras marked uncertain may be any of those given: call them uncertain and never build a point on one of them alone.');
	}
	return out;
}

/** Rahu and Ketu always move backward in their mean motion, so the word would only invite a meaning that is not there. */
const retrogradeText = (g: Graha) => (g.retrograde && g.id !== 'rahu' && g.id !== 'ketu' ? 'retrograde' : '');

function data(c: VedicPayload): string {
	const first = firstSign(c);
	const houses =
		c.houseBase === 'lagna'
			? "whole signs, counted from the Lagna's sign"
			: c.houseBase === 'moon'
				? "whole signs, counted from the Moon's sign (Chandra lagna)"
				: 'none';
	const out = [
		'VEDIC CHART (Jyotish)',
		`Zodiac: sidereal, Lahiri ayanamsa. Rahu and Ketu: ${c.node === 'true' ? 'true' : 'mean'} node.`,
		`Houses: ${houses}.`,
		`Birth time: ${c.timeKnown ? 'known' : 'unknown (positions for the birth day, so some are uncertain)'}.`
	];
	if (c.lagna !== null) {
		const lord = c.grahas.find((g) => g.id === SIGN_LORD[signOf(c.lagna!)])!;
		out.push(
			'',
			`LAGNA: ${SIGN[signOf(c.lagna)]}, ${nakshatraText(c.lagna, [nakshatraOf(c.lagna).index], c.timeKnown)}. ` +
				`Its lord, ${called(lord.id)}, is in ${signAndHouse(lord, first)}.`
		);
	}
	out.push(
		'',
		'GRAHAS (planets)',
		...c.grahas.map((g) =>
			[`${label(g.id)}: ${signAndHouse(g, first)}`, nakshatraText(g.lon, g.nakshatras, c.timeKnown), retrogradeText(g)]
				.filter(Boolean)
				.join(', ')
		)
	);
	if (c.timeKnown && c.lagna !== null) {
		const d9 = [`Lagna ${SIGN[navamsaSign(c.lagna)]}`, ...c.grahas.map((g) => `${NAME[g.id]} ${SIGN[navamsaSign(g.lon)]}`)];
		out.push('', 'NAVAMSA (D9)', d9.join(' | '));
	}
	// Sign aspects only between grahas whose sign is certain.
	const certain = Object.fromEntries(c.grahas.filter((g) => g.signs.length === 1).map((g) => [g.id, g.signs[0]]));
	const drishti = findDrishti(certain);
	out.push(
		'',
		'ASPECTS BY SIGN (drishti, the first planet aspects the second)',
		...(drishti.length ? drishti.map((d) => `${NAME[d.from]} aspects ${NAME[d.to]} (${ordinal(d.count)} sign from ${NAME[d.from]})`) : ['none'])
	);
	if (c.dasha) {
		const d = c.dasha;
		out.push('', 'CURRENT PERIOD (Vimshottari)', `${NAME[d.maha]} mahadasha, ${years(d.mahaYearsLeft)}; ${NAME[d.antar]} antardasha, ${months(d.antarMonthsLeft)}`);
	}
	return out.join('\n');
}

/** The prompt for a Jyotish reading of one chart. */
export function buildVedicPrompt(req: VedicRequest): Prompt {
	const system = [...rules(req), '', `Focus: ${SINGLE_FOCUS[req.topic]}.`, ...unknownTime(req.chart)].join('\n');
	return { system, user: data(req.chart), schema: VEDIC_READING_SCHEMA };
}
