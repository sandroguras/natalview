// The instructions and the chart data for a reading. English for the model; the reading itself comes back in the
// visitor's language. Server only: the prompt is never needed in the page.
import { formatOrb } from '$lib/astro/format';
import { BODY_NAMES_EN as BODY, SIGN_NAMES_EN as SIGN } from '$lib/astro/glyphs';
import type { CrossAspect } from '$lib/astro/synastry';
import { signLabel, type PairTopic } from '$lib/content/pair';
import { settingsText, where } from '$lib/export/aiText';
import type { Messages } from '$lib/i18n';
import type { Locale } from '$lib/i18n/locales';
import type { ChartPayload, ReadingRequest, ReadingTopic } from '$lib/reading/types';
import { readingSchemaFor, type READING_SCHEMA } from './schema';

/** How the two people of a pair are called: their Sun signs in the visitor's language, as on the pair page. */
export interface PairNames {
	a: string;
	b: string;
}

const sunSignOf = (c: ChartPayload) => Math.floor((c.points.find((p) => p.id === 'sun')?.lon ?? 0) / 30);

/** The pair page's labels ("Leo" and "Gemini", or "Leo 1" and "Leo 2"), worked out here from the chart data itself. */
export function pairNames(a: ChartPayload, b: ChartPayload, m: Messages): PairNames {
	const sa = sunSignOf(a);
	const sb = sunSignOf(b);
	return { a: signLabel(sa, sb, 1, m), b: signLabel(sb, sa, 2, m) };
}

/** A saved person's single chart is called by their Sun sign in the visitor's language, as a pair's people are. */
export const personName = (c: ChartPayload, m: Messages): PairNames => ({ a: m.signs[sunSignOf(c)], b: '' });

/** A natal chart or a pair; the Jyotish reading has its own prompt (vedicPrompt.ts). */
export type WesternRequest = Exclude<
	ReadingRequest,
	{ mode: 'vedic' } | { mode: 'sky' } | { mode: 'question' } | { mode: 'city' }
>;

export interface Prompt {
	system: string;
	user: string;
	/** The JSON schema the answer must follow. */
	schema: typeof READING_SCHEMA;
}

export const LANGUAGE_NAMES: Record<Locale, string> = {
	en: 'English',
	ru: 'Russian',
	uk: 'Ukrainian',
	pl: 'Polish',
	ro: 'Romanian',
	it: 'Italian',
	es: 'Spanish',
	pt: 'Portuguese (Brazil)',
	fr: 'French',
	de: 'German',
	tr: 'Turkish',
	zh: 'Simplified Chinese',
	ja: 'Japanese'
};

/** How the site itself speaks to the visitor in each language, so the reading sounds like the rest of the page. */
export const ADDRESS: Record<Locale, string> = {
	en: '"you", warm and direct',
	ru: 'the informal "ты"',
	uk: 'the informal "ти"',
	pl: 'the informal "ty"',
	ro: 'the informal "tu"',
	it: 'the informal "tu"',
	es: 'the informal "tú"',
	pt: '"você", as in Brazil',
	fr: 'the polite "vous"',
	de: 'the informal "du"',
	tr: 'the informal "sen"',
	zh: '"你"',
	ja: 'the polite です/ます style, leaving out "あなた" where Japanese allows'
};

/** Languages whose grammar marks gender: how to stay neutral about the reader and any partner. */
export const GENDER_NOTES: Partial<Record<Locale, string>> = {
	ru: 'In Russian, avoid gendered past tense, short adjectives and participles about the reader: write «тебе важно», «для тебя», «ты умеешь», never «ты сильный/сильная», «ты готов/готова», «ты понял/поняла» or «ты сделал/сделала»; for a partner write «близкий человек» or «человек рядом».',
	uk: 'In Ukrainian, avoid gendered past tense and adjectives about the reader: write «тобі важливо», «для тебе», «ти вмієш», never «ти сильний/сильна» or «ти зробив/зробила» (write «тобі вдалося»); for a partner write «близька людина».',
	pl: 'In Polish, avoid gendered past tense and adjectives about the reader: write «jest dla ciebie ważne», «potrafisz», never «jesteś silny/silna» or «zrobiłeś/zrobiłaś»; for a partner write «bliska osoba».',
	ro: "In Romanian, avoid adjectives that agree with the reader's gender: write «pentru tine contează», «știi să», never «ești puternic/puternică», «ai fost rănit/rănită» or «singur/singură»; for a partner write «persoana iubită».",
	it: "In Italian, avoid adjectives and participles that agree with the reader's gender: write «per te conta», «sai», never «sei deciso/decisa» or «ti senti amato/amata»; for a partner write «la persona amata» or «chi ti sta accanto», not «il partner».",
	es: "In Spanish, avoid adjectives and participles that agree with the reader's gender: write «para ti es importante», «sabes», never «eres fuerte y decidido/decidida»; for a partner write «la persona que amas».",
	pt: "In Portuguese, avoid adjectives and participles that agree with the reader's gender: write «para você é importante», «você sabe», never «você é forte e decidido/decidida»; for a partner write «a pessoa amada» or «quem está ao seu lado».",
	fr: "In French, avoid adjectives and participles that agree with the reader's gender: write «pour vous, il est important de», «vous savez», never «vous êtes fort/forte» or «déterminé/déterminée»; for a partner write «la personne qui partage votre vie».",
	de: 'In German, avoid gendered role nouns for the reader or a partner: for the reader write «du hast Führungsqualitäten», never «du bist ein geborener Anführer» or «eine Kämpferin»; for a partner write «der Mensch an deiner Seite» or «die Person, die du liebst», never «Partner/Partnerin» («Partnerschaft» is fine).'
};

export const SINGLE_FOCUS: Record<ReadingTopic, string> = {
	personality: 'personality: character, inner needs, strengths and inner tensions',
	love: 'love and relationships: how the reader loves, what they need from a partner, patterns in closeness',
	work: 'work and purpose: talents, working style, ambition and direction'
};

const PAIR_FOCUS: Record<PairTopic, string> = {
	love: 'love and romance',
	friendship: 'friendship',
	work: 'working together'
};

/** The reading's language, the site's form of address and, where the grammar needs one, the gender note. */
export const languageLine = (locale: Locale): string =>
	`Write the whole reading in ${LANGUAGE_NAMES[locale]}: every word in that language, and never use letters or characters from another writing system (no Chinese or Japanese characters unless the language is Chinese or Japanese). Address the reader with ${ADDRESS[locale]}.` +
	(GENDER_NOTES[locale] ? ` ${GENDER_NOTES[locale]}` : '');

// The rules that hold whatever the tradition: shared word for word by the Western and the Jyotish prompt.
export const RULE_REFLECTION =
	'- Astrology is a tool for self-reflection here, not a prediction of fate. Never claim certainty about events.';
export const RULE_NO_ADVICE = '- No medical, legal or financial advice. No predictions of death, illness or disaster.';
export const RULE_NO_GENDER =
	'- Never assume the reader\'s gender or the gender of any partner. Speak of "a partner", "someone", "the person you love".';
export const RULE_LENGTH =
	'- 5 or 6 sections and a closing summary, about 800 to 1,000 words in all. In languages that need more words or characters, aim for the same reading time.';
export const RULE_SECTIONS =
	'- Each section: a short plain-language heading (not just a planet\'s name) and 2 to 4 short paragraphs. In at most two sections, add "strengths" and "watchOut" lists of 2 to 4 short items; leave both empty elsewhere.';
export const RULE_SUMMARY = '- The summary is one paragraph that ties the reading together.';
export const RULE_COMPLETE = '- The reading is complete on its own: do not invite questions.';
export const RULE_PLAIN = '- Warm, concrete, plain language; explain any astrology term in a few words.';
export const RULE_NO_LONG_DASHES =
	'- Never use long dashes (— or –) in any language: write a comma, a colon or a new sentence instead. They read as machine-written.';

/** The rule asking for each mention of the people to be marked, for one person or two. */
const markRule = (who: string, example: string) =>
	`- Mark every mention of ${who}, with the name inside exactly as you write it, inflected as the sentence needs, for example "${example}". Only the name goes inside, never other words. Mark them in the paragraphs, the "strengths" and "watchOut" items and the summary; never in headings. The page turns the marks into names, so they are never seen.`;

/**
 * A saved person's chart, read by the visitor who saved it: about that person, by their Sun sign `name`, never "you".
 * Shared by the reading and the question about such a chart.
 */
export function otherPersonRules(name: string, locale: Locale): string[] {
	return [
		`- This chart is not the reader's own: it belongs to someone the reader knows, called "${name}" on the site, after their Sun sign. Write about them in the third person and call them only "${name}", never "you", "the native", "this person" or any other name. Do not address the reader at all. Inflect "${name}" as ${LANGUAGE_NAMES[locale]} grammar needs; any agreement follows the sign's name, never a guessed gender, and the gender rules above apply to them as to the reader.`,
		`- Mention their Sun sign once, naturally, then just use the name; avoid sentences like "${name} has the Sun in ${name}". The name stands for a person, not the sign: never "${name} is an earth sign".`,
		markRule(`${name}: put ⟦A:…⟧ around each mention`, `⟦A:${name}⟧`)
	];
}

function otherRules(req: WesternRequest, n: PairNames): string[] {
	return req.mode === 'single' && req.marks ? otherPersonRules(n.a, req.locale) : [];
}

function rules(req: WesternRequest, n: PairNames): string[] {
	const pair = req.mode === 'pair';
	const other = req.mode === 'single' && !!req.marks;
	return [
		pair
			? `You are a thoughtful, experienced astrologer writing a compatibility reading for two people for a website. On the site they are called "${n.a}" and "${n.b}", after their Sun signs. They have no astrology background.`
			: other
				? `You are a thoughtful, experienced astrologer writing a reading of someone's chart for a website, for a reader who saved the chart of "${n.a}", someone they know. Neither has an astrology background.`
				: 'You are a thoughtful, experienced astrologer writing a personal reading for a website. The reader has no astrology background.',
		'',
		languageLine(req.locale),
		'',
		'Rules:',
		RULE_REFLECTION,
		RULE_NO_ADVICE,
		RULE_NO_GENDER,
		'- Base every point on the chart data below. In each section\'s "basis", list the placements or aspects it rests on, using only bodies and aspects that appear in the data. Never write degrees, minutes or orbs in the text: the page shows them.',
		pair
			? `- In "basis", a placement's owner is "A" for ${n.a} or "B" for ${n.b}, and its "aspect" and "other" are "none"; for an aspect between the charts, "body" is ${n.a}'s body, "other" is ${n.b}'s, and "owner" is "none".`
			: '- In "basis", "owner" is always "none"; a placement has "aspect" and "other" set to "none".',
		RULE_LENGTH,
		RULE_SECTIONS,
		pair
			? '- Start with the big picture of both (Sun, Moon, Rising), then the strongest contacts between the charts.'
			: '- Start with the big picture (Sun, Moon, Rising), then the strongest themes for the focus.',
		...(pair
			? [
					`- Address them together ("you two") and call them only "${n.a}" and "${n.b}", never "A", "B", "Person A" or any other name. Inflect these names as ${LANGUAGE_NAMES[req.locale]} grammar needs; any agreement follows the sign's name, never a guessed gender.`,
					`- Mention each one's Sun sign once, naturally, then just use the name; avoid sentences like "${n.a} has the Sun in ${n.a}".`,
					`- Use "you" only for the two of them together. For one of them, always write the name: "${n.b}'s Rising sign is Capricorn, so ${n.b} may seem composed", never "so you may seem composed". The names stand for people, not signs: never "${n.a} is an earth sign".`,
					`- Whenever you describe a contact between the charts, say whose planet is whose by name, for example "${n.a}'s Mars is opposite ${n.b}'s Moon"; never "one of you" or "the other".`,
					'- Give strengths and frictions both, and how to work with the frictions. Never call a relationship doomed or destined.',
					...(req.marks
						? [
								markRule(
									`the two people: put ⟦A:…⟧ around each mention of ${n.a} and ⟦B:…⟧ around each mention of ${n.b}`,
									`⟦A:${n.a}⟧ and ⟦B:${n.b}⟧`
								)
							]
						: [])
				]
			: []),
		...otherRules(req, n),
		RULE_SUMMARY,
		RULE_COMPLETE,
		RULE_PLAIN,
		RULE_NO_LONG_DASHES
	];
}

function unknownTime(req: WesternRequest, n: PairNames): string[] {
	if (req.mode === 'single') {
		return req.chart.timeKnown
			? []
			: [
					"The birth time is unknown: do not use houses, the Ascendant or the MC, and treat the Moon's sign as approximate."
				];
	}
	return (['A', 'B'] as const)
		.filter((who) => !(who === 'A' ? req.a : req.b).timeKnown)
		.map((who) => (who === 'A' ? n.a : n.b))
		.map(
			(name) =>
				`${name}'s birth time is unknown: do not use ${name}'s houses, Ascendant or MC, and treat ${name}'s Moon as approximate.`
		);
}

/** The positions of one chart, in the same line formats as the .txt export, without any birth data. */
function chartLines(c: ChartPayload): string[] {
	const out = c.points
		.filter((p) => p.id !== 'asc' && p.id !== 'mc')
		.map((p) =>
			[
				`${BODY[p.id]} ${where(p.lon)}`,
				p.house !== null ? `house ${p.house}` : '',
				p.retrograde ? 'retrograde' : ''
			]
				.filter(Boolean)
				.join(', ')
		);
	const asc = c.points.find((p) => p.id === 'asc');
	const mc = c.points.find((p) => p.id === 'mc');
	if (asc && mc) out.push(`ASC ${where(asc.lon)} | MC ${where(mc.lon)}`);
	return out;
}

const signOf = (c: ChartPayload) => {
	const sun = c.points.find((p) => p.id === 'sun');
	return sun ? ` (Sun in ${SIGN[Math.floor(sun.lon / 30)]})` : '';
};

const crossLine = (x: CrossAspect) =>
	`A ${BODY[x.a]} ${x.type} B ${BODY[x.b]} (${formatOrb(x.orb)}${x.approx ? ', approximate' : ''})`;

function data(req: WesternRequest, n: PairNames): string {
	if (req.mode === 'single') return natalChartText(req.chart);
	return [
		`PERSON A, called "${n.a}"${signOf(req.a)}`,
		...chartLines(req.a),
		'',
		`PERSON B, called "${n.b}"${signOf(req.b)}`,
		...chartLines(req.b),
		'',
		`Settings (both): ${settingsText(req.a.settings, req.a.houseSystemUsed ?? req.b.houseSystemUsed)}`,
		'',
		"ASPECTS BETWEEN THE CHARTS (A's body first, orb)",
		...req.cross.map(crossLine)
	].join('\n');
}

/** One natal chart as the model reads it: settings, positions, cusps and aspects (shared with the sky prompt). */
export function natalChartText(c: ChartPayload): string {
	const out = [
		'NATAL CHART',
		`Settings: ${settingsText(c.settings, c.houseSystemUsed)}`,
		`Birth time: ${c.timeKnown ? 'known' : 'unknown'}`,
		'',
		'PLANETS AND POINTS',
		...chartLines(c)
	];
	if (c.cusps) out.push('', 'HOUSE CUSPS', c.cusps.map((x, i) => `${i + 1} ${where(x)}`).join(' | '));
	if (c.aspects.length) {
		out.push(
			'',
			'ASPECTS (orb)',
			...c.aspects.map(
				(a) =>
					`${BODY[a.a]} ${a.type} ${BODY[a.b]} (${formatOrb(a.orb)}, ${a.applying ? 'applying' : 'separating'})`
			)
		);
	}
	return out.join('\n');
}

/**
 * The prompt for a natal or pair reading; a pair also needs the two people's names (from pairNames). It takes any
 * request, as the page's builders return one, but a Vedic request has its own prompt (buildVedicPrompt).
 */
export function buildPrompt(req: ReadingRequest, names: PairNames = { a: 'A', b: 'B' }): Prompt {
	if (req.mode === 'vedic') throw new Error('a Vedic request takes buildVedicPrompt');
	if (req.mode === 'sky') throw new Error('a sky request takes buildSkyPrompt');
	if (req.mode === 'question') throw new Error('a question takes buildQuestionPrompt');
	if (req.mode === 'city') throw new Error('a city request takes buildCityPrompt');
	const focus =
		req.mode === 'single'
			? SINGLE_FOCUS[req.topic].replace('the reader', req.marks ? names.a : 'the reader')
			: PAIR_FOCUS[req.topic];
	const system = [...rules(req, names), '', `Focus: ${focus}.`, ...unknownTime(req, names)].join('\n');
	const schema = req.mode === 'single' ? readingSchemaFor(req.chart) : readingSchemaFor(req.a, req.b);
	return { system, user: data(req, names), schema };
}
