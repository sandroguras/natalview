import { describe, expect, it } from 'vitest';
import type { ChartPayload } from '$lib/reading/types';
import { buildPrompt, RULE_NO_LONG_DASHES } from './prompt';
import { READING_SCHEMA, VEDIC_READING_SCHEMA } from './schema';
import { buildVedicPrompt } from './vedicPrompt';
import { knownTime, unknownTime } from './vedicFixture';

/** A long dash anywhere but in the shared rule that names the two characters to forbid them. */
const hasLongDash = (text: string) => /[\u2014\u2013]/.test(text.replace(RULE_NO_LONG_DASHES, ''));

describe('Vedic prompt, birth time known', () => {
	const { system, user, schema } = buildVedicPrompt(knownTime('personality', 'ru'));

	it('speaks as a Jyotish astrologer, in the visitor\'s language, with the focus', () => {
		expect(system).toContain('Jyotish (Vedic) astrologer');
		expect(system).toContain('Write the whole reading in Russian');
		expect(system).toContain('Focus: personality');
		expect(system).toContain('sidereal');
		expect(system).toMatch(/never .*tropical/i);
	});

	it('carries the chart the Jyotish way: Lahiri, the Lagna, every graha, the Moon\'s nakshatra, the period', () => {
		expect(user).toContain('Lahiri');
		expect(user).toContain('LAGNA: Leo');
		expect(user).toMatch(/^Rahu: Libra, house 3/m);
		for (const name of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu']) expect(user).toMatch(new RegExp(`^${name}( \\([A-Za-z]+\\))?: `, 'm'));
		expect(user).toMatch(/^Moon \(Chandra\): Taurus, house 10, nakshatra Rohini, pada \d/m);
		expect(user).toContain('NAVAMSA (D9)');
		expect(user).toContain('ASPECTS BY SIGN');
		expect(user).toContain('CURRENT PERIOD (Vimshottari)');
		expect(user).toContain('Ketu mahadasha, about 5 years left; Moon antardasha, about 3 months left');
	});

	it('names where the Lagna\'s lord sits', () => {
		expect(user).toMatch(/Its lord, the Sun, is in Aries, house 9/);
	});

	it('holds no date, year, degree, outer planet, Ascendant or long dash', () => {
		for (const text of [system, user]) {
			expect(text).not.toMatch(/\d{4}/);
			expect(text).not.toMatch(/°/);
			expect(text).not.toMatch(/Uranus|Neptune|Pluto|Ascendant/);
			expect(hasLongDash(text)).toBe(false);
		}
	});

	it('tells the model never to state dates, years, ages or degrees', () => {
		expect(system).toMatch(/never write degrees/i);
		expect(system).toMatch(/calendar dates/);
		expect(system).toMatch(/age/);
	});

	it('gives the basis rules for a placement, a sign aspect and the period', () => {
		expect(system).toContain('"drishti"');
		expect(system).toContain('"period"');
		expect(system).toContain('"lagna"');
	});

	it('says every month left in the sub-period, more than a year of them too', () => {
		const req = knownTime();
		req.chart.dasha = { maha: 'saturn', antar: 'saturn', mahaYearsLeft: 12, antarMonthsLeft: 16 };
		expect(buildVedicPrompt(req).user).toContain('Saturn antardasha, about 16 months left');
	});

	it('never calls Rahu or Ketu retrograde, though the true node says they are', () => {
		const req = knownTime();
		expect(req.chart.grahas.filter((g) => g.id === 'rahu' || g.id === 'ketu').every((g) => g.retrograde)).toBe(true);
		const { user } = buildVedicPrompt(req);
		expect(user).toMatch(/^Saturn \(Shani\): .*, retrograde$/m);
		for (const line of user.split('\n').filter((l) => /^(Rahu|Ketu): /.test(l))) expect(line).not.toContain('retrograde');
	});

	it('lists the sign aspects and the navamsa exactly', () => {
		expect(user.split('\n')).toContain('Mars aspects Saturn (8th sign from Mars)');
		expect(user).toMatch(/^Lagna Cancer \| /m);
	});

	it('reads a Lagna a hair below a sign border in the next sign, as the page and the check do', () => {
		const req = knownTime();
		req.chart.lagna = 30 - 1e-12;
		const { user } = buildVedicPrompt(req);
		expect(user).toContain('LAGNA: Taurus');
		expect(user).toMatch(/Its lord, Venus, /);
	});

	it('answers in the Vedic schema', () => {
		expect(schema).toBe(VEDIC_READING_SCHEMA);
	});
});

describe('Vedic prompt, birth time unknown', () => {
	it('counts houses from the Moon and calls a two-sign graha uncertain', () => {
		const { system, user } = buildVedicPrompt(unknownTime('moon'));
		expect(system).toContain('Chandra lagna');
		expect(system).toContain('The birth time is unknown');
		expect(user).toContain('house 1');
		expect(user).toMatch(/^Mercury \(Budha\): Aries or Taurus, uncertain/m);
		expect(user).not.toContain('LAGNA');
		expect(user).not.toContain('NAVAMSA');
		expect(user).not.toContain('pada');
	});

	it('has no houses at all without a house base, and the Moon uncertain', () => {
		const { system, user } = buildVedicPrompt(unknownTime(null));
		expect(system).toMatch(/no houses/i);
		expect(user).not.toMatch(/house \d/);
		expect(user).toMatch(/^Moon \(Chandra\): Taurus or Gemini, uncertain/m);
		expect(user).toContain('Rohini or Mrigashira, uncertain');
		expect(system).not.toContain('Chandra lagna');
	});

	it('leaves a graha of uncertain sign out of the sign aspects', () => {
		const { user } = buildVedicPrompt(unknownTime('moon'));
		const aspects = user.slice(user.indexOf('ASPECTS BY SIGN')).split('\n').slice(1);
		expect(aspects.length).toBeGreaterThan(0);
		for (const line of aspects) expect(line).not.toContain('Mercury');
	});

	it('opens with the Moon, its nakshatra and the Sun when both are certain', () => {
		const { system } = buildVedicPrompt(unknownTime('moon'));
		expect(system).toContain('- Start with the Moon, its nakshatra and the Sun, then the strongest themes for the focus.');
	});

	it("opens with the Moon's sign and the Sun when only its nakshatra is uncertain", () => {
		const req = unknownTime('moon');
		Object.assign(req.chart.grahas.find((g) => g.id === 'moon')!, { lon: 52, nakshatras: [3, 4] });
		const { system } = buildVedicPrompt(req);
		expect(system).toContain("- Start with the Moon's sign and the Sun, then the strongest themes for the focus. Mention the Moon's nakshatra only as a possibility: it is uncertain.");
		expect(system).not.toContain('Start with the Moon, its nakshatra');
	});

	it("opens with the Sun when the Moon's sign is uncertain", () => {
		const { system } = buildVedicPrompt(unknownTime(null));
		expect(system).toContain("- Start with the Sun, then the Moon, saying plainly that the Moon's sign is uncertain without a birth time; then the strongest themes for the focus.");
		expect(system).not.toContain('Start with the Moon');
	});

	it('has no current period without one', () => {
		for (const req of [unknownTime('moon'), unknownTime(null)]) expect(buildVedicPrompt(req).user).not.toContain('CURRENT PERIOD');
		const req = knownTime();
		req.chart.dasha = null;
		const { system, user } = buildVedicPrompt(req);
		expect(user).not.toContain('CURRENT PERIOD');
		expect(system).not.toContain('"period"');
	});

	it('says less than a year or a month when that is what is left', () => {
		const req = knownTime();
		req.chart.dasha = { maha: 'venus', antar: 'venus', mahaYearsLeft: 0, antarMonthsLeft: 0 };
		expect(buildVedicPrompt(req).user).toContain('Venus mahadasha, less than a year left; Venus antardasha, less than a month left');
	});

	it('holds no date, year, degree or long dash', () => {
		for (const req of [unknownTime('moon', 'de'), unknownTime(null, 'ja')]) {
			const { system, user } = buildVedicPrompt(req);
			for (const text of [system, user]) {
				expect(text).not.toMatch(/\d{4}/);
				expect(text).not.toMatch(/°/);
				expect(hasLongDash(text)).toBe(false);
			}
		}
	});
});

/** The Western prompt's system text as it was before the Vedic mode was added, pinned word for word. */
describe('Western prompt, unchanged', () => {
	const chart: ChartPayload = {
		points: [{ id: 'sun', lon: 100.5, house: null, retrograde: false }],
		cusps: null,
		aspects: [],
		settings: { zodiac: 'tropical', houseSystem: 'placidus', node: 'true' },
		houseSystemUsed: null,
		timeKnown: false
	};

	it('keeps the single and pair system text and the Western schema', () => {
		const single = buildPrompt({ mode: 'single', topic: 'love', locale: 'ru', chart });
		const pair = buildPrompt({ mode: 'pair', topic: 'work', locale: 'de', a: { ...chart, timeKnown: true }, b: chart, cross: [] }, { a: 'Krebs 1', b: 'Krebs 2' });
		expect(single.system).toBe(WESTERN_SINGLE);
		expect(pair.system).toBe(WESTERN_PAIR);
		expect(single.schema).toBe(READING_SCHEMA);
		expect(pair.schema).toBe(READING_SCHEMA);
	});

	it('leaves a Vedic request to its own prompt', () => {
		expect(() => buildPrompt(knownTime())).toThrow();
	});
});

const WESTERN_SINGLE =
	'You are a thoughtful, experienced astrologer writing a personal reading for a website. The reader has no astrology background.\n' +
	'\n' +
	'Write the whole reading in Russian: every word in that language, and never use letters or characters from another writing system (no Chinese or Japanese characters unless the language is Chinese or Japanese). Address the reader with the informal "ты". In Russian, avoid gendered past tense, short adjectives and participles about the reader: write «тебе важно», «для тебя», «ты умеешь», never «ты сильный/сильная», «ты готов/готова», «ты понял/поняла» or «ты сделал/сделала»; for a partner write «близкий человек» or «человек рядом».\n' +
	'\n' +
	'Rules:\n' +
	'- Astrology is a tool for self-reflection here, not a prediction of fate. Never claim certainty about events.\n' +
	'- No medical, legal or financial advice. No predictions of death, illness or disaster.\n' +
	'- Never assume the reader\'s gender or the gender of any partner. Speak of "a partner", "someone", "the person you love".\n' +
	'- Base every point on the chart data below. In each section\'s "basis", list the placements or aspects it rests on, using only bodies and aspects that appear in the data. Never write degrees, minutes or orbs in the text: the page shows them.\n' +
	'- In "basis", "owner" is always "none"; a placement has "aspect" and "other" set to "none".\n' +
	'- 5 or 6 sections and a closing summary, about 800 to 1,000 words in all. In languages that need more words or characters, aim for the same reading time.\n' +
	'- Each section: a short plain-language heading (not just a planet\'s name) and 2 to 4 short paragraphs. In at most two sections, add "strengths" and "watchOut" lists of 2 to 4 short items; leave both empty elsewhere.\n' +
	'- Start with the big picture (Sun, Moon, Rising), then the strongest themes for the focus.\n' +
	'- The summary is one paragraph that ties the reading together.\n' +
	'- The reading is complete on its own: do not invite questions.\n' +
	'- Warm, concrete, plain language; explain any astrology term in a few words.\n' +
	'- Never use long dashes (\u2014 or \u2013) in any language: write a comma, a colon or a new sentence instead. They read as machine-written.\n' +
	'\n' +
	'Focus: love and relationships: how the reader loves, what they need from a partner, patterns in closeness.\n' +
	'The birth time is unknown: do not use houses, the Ascendant or the MC, and treat the Moon\'s sign as approximate.';

const WESTERN_PAIR =
	'You are a thoughtful, experienced astrologer writing a compatibility reading for two people for a website. On the site they are called "Krebs 1" and "Krebs 2", after their Sun signs. They have no astrology background.\n' +
	'\n' +
	'Write the whole reading in German: every word in that language, and never use letters or characters from another writing system (no Chinese or Japanese characters unless the language is Chinese or Japanese). Address the reader with the informal "du". In German, avoid gendered role nouns for the reader or a partner: for the reader write «du hast Führungsqualitäten», never «du bist ein geborener Anführer» or «eine Kämpferin»; for a partner write «der Mensch an deiner Seite» or «die Person, die du liebst», never «Partner/Partnerin» («Partnerschaft» is fine).\n' +
	'\n' +
	'Rules:\n' +
	'- Astrology is a tool for self-reflection here, not a prediction of fate. Never claim certainty about events.\n' +
	'- No medical, legal or financial advice. No predictions of death, illness or disaster.\n' +
	'- Never assume the reader\'s gender or the gender of any partner. Speak of "a partner", "someone", "the person you love".\n' +
	'- Base every point on the chart data below. In each section\'s "basis", list the placements or aspects it rests on, using only bodies and aspects that appear in the data. Never write degrees, minutes or orbs in the text: the page shows them.\n' +
	'- In "basis", a placement\'s owner is "A" for Krebs 1 or "B" for Krebs 2, and its "aspect" and "other" are "none"; for an aspect between the charts, "body" is Krebs 1\'s body, "other" is Krebs 2\'s, and "owner" is "none".\n' +
	'- 5 or 6 sections and a closing summary, about 800 to 1,000 words in all. In languages that need more words or characters, aim for the same reading time.\n' +
	'- Each section: a short plain-language heading (not just a planet\'s name) and 2 to 4 short paragraphs. In at most two sections, add "strengths" and "watchOut" lists of 2 to 4 short items; leave both empty elsewhere.\n' +
	'- Start with the big picture of both (Sun, Moon, Rising), then the strongest contacts between the charts.\n' +
	'- Address them together ("you two") and call them only "Krebs 1" and "Krebs 2", never "A", "B", "Person A" or any other name. Inflect these names as German grammar needs; any agreement follows the sign\'s name, never a guessed gender.\n' +
	'- Mention each one\'s Sun sign once, naturally, then just use the name; avoid sentences like "Krebs 1 has the Sun in Krebs 1".\n' +
	'- Use "you" only for the two of them together. For one of them, always write the name: "Krebs 2\'s Rising sign is Capricorn, so Krebs 2 may seem composed", never "so you may seem composed". The names stand for people, not signs: never "Krebs 1 is an earth sign".\n' +
	'- Whenever you describe a contact between the charts, say whose planet is whose by name, for example "Krebs 1\'s Mars is opposite Krebs 2\'s Moon"; never "one of you" or "the other".\n' +
	'- Give strengths and frictions both, and how to work with the frictions. Never call a relationship doomed or destined.\n' +
	'- The summary is one paragraph that ties the reading together.\n' +
	'- The reading is complete on its own: do not invite questions.\n' +
	'- Warm, concrete, plain language; explain any astrology term in a few words.\n' +
	'- Never use long dashes (\u2014 or \u2013) in any language: write a comma, a colon or a new sentence instead. They read as machine-written.\n' +
	'\n' +
	'Focus: working together.\n' +
	'Krebs 2\'s birth time is unknown: do not use Krebs 2\'s houses, Ascendant or MC, and treat Krebs 2\'s Moon as approximate.';
