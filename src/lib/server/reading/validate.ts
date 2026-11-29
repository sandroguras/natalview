// The reading endpoint takes a chart, and free text only as a question of at most QUESTION_MAX_CHARS: anything that is
// not exactly the shape the page sends is refused.
import { SYNASTRY_BODIES, type CrossAspect } from '$lib/astro/synastry';
import { ROW_ORDER, type Aspect, type AspectType, type BodyId, type ChartSettings, type HouseSystem } from '$lib/astro/types';
import { PAIR_TOPICS, type PairTopic } from '$lib/content/pair';
import { isLocale } from '$lib/i18n/locales';
import { CITY_MAX_LINES, CITY_NAME_MAX_CHARS, QUESTION_MAX_CHARS, READING_TOPICS, SKY_TOPICS, YEAR_SESSION, type ChartPayload, type YearPayload, type CityPayload, type ReadingRequest, type ReadingTopic, type SkyPayload, type SkyTopic, type VedicPayload } from '$lib/reading/types';
import { LINE_KINDS, MAP_PLANETS } from '$lib/astro/lines';
import { THEME_KEYS, type ThemeKey } from '$lib/map/places';
import { RING_BODIES, SKY_MAX_DAY, SKY_MIN_DAY, TRANSIT_BODIES, TRANSIT_ORBS, type NatalTarget } from '$lib/astro/transits';
import { nakshatraOf, signOf } from '$lib/vedic/nakshatra';
import { GRAHA_ORDER } from '$lib/vedic/types';

/** A request body longer than this is refused before parsing (a pair is about 15 000 characters). */
export const MAX_BODY_CHARS = 32_000;

const ASPECT_TYPES: readonly AspectType[] = ['conjunction', 'sextile', 'square', 'trine', 'opposition'];
const HOUSE_SYSTEMS: readonly HouseSystem[] = ['placidus', 'whole-sign', 'koch', 'equal', 'porphyry', 'regiomontanus', 'campanus'];
const MAX_ORB = 15;

/** Thrown inside the parser to bail out; never leaves this module. */
class Refused extends Error {}
const refuse = (): never => {
	throw new Refused();
};

type Obj = Record<string, unknown>;

/** A plain object with exactly these keys, no more, no fewer. */
function exact(v: unknown, keys: readonly string[]): Obj {
	if (typeof v !== 'object' || v === null || Array.isArray(v)) refuse();
	const o = v as Obj;
	const own = Object.keys(o);
	if (own.length !== keys.length || !keys.every((k) => own.includes(k))) refuse();
	return o;
}

const oneOf = <T extends string>(v: unknown, list: readonly T[]): T => (list.includes(v as T) ? (v as T) : refuse());
const bool = (v: unknown): boolean => (typeof v === 'boolean' ? v : refuse());
const num = (v: unknown, min: number, max: number, maxInclusive = true): number =>
	typeof v === 'number' && Number.isFinite(v) && v >= min && (maxInclusive ? v <= max : v < max) ? v : refuse();
const lon = (v: unknown) => num(v, 0, 360, false);
const list = (v: unknown, maxLen: number): unknown[] => (Array.isArray(v) && v.length <= maxLen ? v : refuse());
const body = (v: unknown): BodyId => oneOf(v, ROW_ORDER);

function aspect(v: unknown): Aspect {
	const o = exact(v, ['a', 'b', 'type', 'orb', 'applying']);
	return { a: body(o.a), b: body(o.b), type: oneOf(o.type, ASPECT_TYPES), orb: num(o.orb, 0, MAX_ORB), applying: bool(o.applying) };
}

function crossAspect(v: unknown): CrossAspect {
	const o = exact(v, ['a', 'b', 'type', 'orb', 'approx']);
	return { a: body(o.a), b: body(o.b), type: oneOf(o.type, ASPECT_TYPES), orb: num(o.orb, 0, MAX_ORB), approx: bool(o.approx) };
}

function settings(v: unknown): ChartSettings {
	const o = exact(v, ['zodiac', 'houseSystem', 'node']);
	return {
		zodiac: oneOf(o.zodiac, ['tropical', 'sidereal-lahiri'] as const),
		houseSystem: oneOf(o.houseSystem, HOUSE_SYSTEMS),
		node: oneOf(o.node, ['true', 'mean'] as const)
	};
}

function chart(v: unknown): ChartPayload {
	const o = exact(v, ['points', 'cusps', 'aspects', 'settings', 'houseSystemUsed', 'timeKnown']);
	const points = list(o.points, ROW_ORDER.length).map((p) => {
		const q = exact(p, ['id', 'lon', 'house', 'retrograde']);
		const house = q.house === null ? null : Number.isInteger(q.house) ? num(q.house, 1, 12) : refuse();
		return { id: body(q.id), lon: lon(q.lon), house, retrograde: bool(q.retrograde) };
	});
	if (points.length === 0 || new Set(points.map((p) => p.id)).size !== points.length) refuse();
	const cusps = o.cusps === null ? null : list(o.cusps, 12).map(lon);
	if (cusps && cusps.length !== 12) refuse();
	const n = ROW_ORDER.length;
	return {
		points,
		cusps,
		aspects: list(o.aspects, (n * (n - 1)) / 2).map(aspect),
		settings: settings(o.settings),
		houseSystemUsed: o.houseSystemUsed === null ? null : oneOf(o.houseSystemUsed, HOUSE_SYSTEMS),
		timeKnown: bool(o.timeKnown)
	};
}

const int = (v: unknown, min: number, max: number): number => (Number.isInteger(v) ? num(v, min, max) : refuse());
const graha = (v: unknown) => oneOf(v, GRAHA_ORDER);

/** 1 to `max` distinct integers in 0..`top`, the first one (or any one) being `must`. */
function picks(v: unknown, max: number, top: number, must: number, mustBeFirst: boolean): number[] {
	const out = list(v, max).map((x) => int(x, 0, top));
	if (out.length === 0 || new Set(out).size !== out.length) refuse();
	if (mustBeFirst ? out[0] !== must : !out.includes(must)) refuse();
	return out;
}

/**
 * A Vedic chart as the page sends it, every sign and nakshatra agreeing with its longitude. Without a birth time
 * there is no lagna, no period and no houses from the lagna; with one, nothing is uncertain.
 */
function vedicChart(v: unknown): VedicPayload {
	const o = exact(v, ['timeKnown', 'houseBase', 'node', 'lagna', 'grahas', 'dasha']);
	const timeKnown = bool(o.timeKnown);
	const houseBase = o.houseBase === null ? null : oneOf(o.houseBase, ['lagna', 'moon'] as const);
	const grahas = list(o.grahas, GRAHA_ORDER.length).map((g, i) => {
		const q = exact(g, ['id', 'lon', 'retrograde', 'signs', 'nakshatras']);
		const id = graha(q.id);
		if (id !== GRAHA_ORDER[i]) refuse();
		const l = lon(q.lon);
		const signs = picks(q.signs, 2, 11, signOf(l), true);
		const nakshatras = picks(q.nakshatras, 3, 26, nakshatraOf(l).index, false);
		if (timeKnown && (signs.length !== 1 || nakshatras.length !== 1)) refuse();
		return { id, lon: l, retrograde: bool(q.retrograde), signs, nakshatras };
	});
	if (grahas.length !== GRAHA_ORDER.length) refuse();
	const lagna = o.lagna === null ? null : lon(o.lagna);
	let dasha: VedicPayload['dasha'] = null;
	if (o.dasha !== null) {
		const d = exact(o.dasha, ['maha', 'antar', 'mahaYearsLeft', 'antarMonthsLeft']);
		dasha = { maha: graha(d.maha), antar: graha(d.antar), mahaYearsLeft: int(d.mahaYearsLeft, 0, 20), antarMonthsLeft: int(d.antarMonthsLeft, 0, 40) };
	}
	if (timeKnown ? lagna === null || houseBase !== 'lagna' : lagna !== null || dasha !== null || houseBase === 'lagna') refuse();
	// Houses from the Moon only make sense when the Moon's sign is certain.
	if (houseBase === 'moon' && grahas.find((g) => g.id === 'moon')!.signs.length !== 1) refuse();
	return { timeKnown, houseBase, node: oneOf(o.node, ['true', 'mean'] as const), lagna, grahas, dasha };
}

const TARGETS: readonly NatalTarget[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'asc', 'mc'];
const TIMED_ONLY: readonly NatalTarget[] = ['moon', 'asc', 'mc'];
const MAX_ORB_SKY = Math.max(...Object.values(TRANSIT_ORBS));
const months = (v: unknown) => int(v, 0, 60);

/** The day's sky: exactly the ten planets in order, slow transits only, no house or Moon/angle without a birth time. */
function skyPart(v: unknown, timeKnown: boolean): SkyPayload {
	const o = exact(v, ['daysFromToday', 'transits', 'contacts', 'coming']);
	const natal = (x: unknown): NatalTarget => {
		const n = oneOf(x, TARGETS);
		return !timeKnown && TIMED_ONLY.includes(n) ? refuse() : n;
	};
	const transits = list(o.transits, RING_BODIES.length).map((t, i) => {
		const q = exact(t, ['id', 'lon', 'retrograde', 'house']);
		if (q.id !== RING_BODIES[i]) refuse();
		const house = timeKnown ? int(q.house, 1, 12) : q.house === null ? null : refuse();
		return { id: RING_BODIES[i], lon: lon(q.lon), retrograde: bool(q.retrograde), house };
	});
	if (transits.length !== RING_BODIES.length) refuse();
	return {
		daysFromToday: int(o.daysFromToday, SKY_MIN_DAY, SKY_MAX_DAY),
		transits,
		contacts: list(o.contacts, TRANSIT_BODIES.length * TARGETS.length).map((c) => {
			const q = exact(c, ['transit', 'natal', 'type', 'orb', 'applying', 'monthsSinceStart', 'monthsToExact', 'monthsToEnd']);
			return {
				transit: oneOf(q.transit, TRANSIT_BODIES), natal: natal(q.natal), type: oneOf(q.type, ASPECT_TYPES), orb: num(q.orb, 0, MAX_ORB_SKY),
				applying: bool(q.applying), monthsSinceStart: months(q.monthsSinceStart),
				monthsToExact: q.monthsToExact === null ? null : months(q.monthsToExact), monthsToEnd: months(q.monthsToEnd)
			};
		}),
		coming: list(o.coming, 5).map((c) => {
			const q = exact(c, ['transit', 'natal', 'type', 'monthsToStart']);
			return { transit: oneOf(q.transit, TRANSIT_BODIES), natal: natal(q.natal), type: oneOf(q.type, ASPECT_TYPES), monthsToStart: int(q.monthsToStart, 0, 12) };
		})
	};
}

/** A month of "Your 2027": the same planets and contacts as a sky day, over a whole month, and its two lunations. */
function yearPart(v: unknown, timeKnown: boolean): YearPayload {
	const o = exact(v, ['month', 'transits', 'contacts', 'newMoon', 'fullMoon']);
	const natal = (x: unknown): NatalTarget => {
		const n = oneOf(x, TARGETS);
		return !timeKnown && TIMED_ONLY.includes(n) ? refuse() : n;
	};
	const house = (x: unknown) => (timeKnown ? int(x, 1, 12) : x === null ? null : refuse());
	const transits = list(o.transits, RING_BODIES.length).map((t, i) => {
		const q = exact(t, ['id', 'lon', 'retrograde', 'house']);
		if (q.id !== RING_BODIES[i]) refuse();
		return { id: RING_BODIES[i], lon: lon(q.lon), retrograde: bool(q.retrograde), house: house(q.house) };
	});
	if (transits.length !== RING_BODIES.length) refuse();
	const lunation = (x: unknown) => {
		if (x === null) return null;
		const q = exact(x, ['lon', 'house']);
		return { lon: lon(q.lon), house: house(q.house) };
	};
	return {
		month: int(o.month, 1, 12),
		transits,
		contacts: list(o.contacts, TRANSIT_BODIES.length * TARGETS.length).map((c) => {
			const q = exact(c, ['transit', 'natal', 'type', 'orb', 'applying', 'begins', 'exact', 'ends']);
			return {
				transit: oneOf(q.transit, TRANSIT_BODIES), natal: natal(q.natal), type: oneOf(q.type, ASPECT_TYPES), orb: num(q.orb, 0, MAX_ORB_SKY),
				applying: bool(q.applying), begins: bool(q.begins), exact: bool(q.exact), ends: bool(q.ends)
			};
		}),
		newMoon: lunation(o.newMoon),
		fullMoon: lunation(o.fullMoon)
	};
}

/**
 * A visitor's question: text of 1 to QUESTION_MAX_CHARS characters once trimmed, with no control characters but
 * line breaks and tabs (they become spaces). Counted in characters, so whatever the page's field allows passes.
 */
function question(v: unknown): string {
	if (typeof v !== 'string') refuse();
	const t = (v as string).replace(/\r\n?/g, '\n').replace(/\t/g, ' ').trim();
	if (t.length === 0 || [...t].length > QUESTION_MAX_CHARS || /[\u0000-\u0009\u000b-\u001f\u007f]/.test(t)) refuse();
	return t;
}

/**
 * A city as the map sends it: a place name (letters, marks, spaces and the punctuation names have), an ISO country
 * code, and at most CITY_MAX_LINES of the reader's lines within 700 km. Nothing else gets into the prompt.
 */
function city(v: unknown): CityPayload {
	const o = exact(v, ['name', 'country', 'lines']);
	const name = typeof o.name === 'string' ? o.name.trim() : refuse();
	// Names carry all sorts of punctuation (Ta‘izz, North Ossetia–Alania, ボスニア・ヘルツェゴビナ): letters, marks, digits,
	// spaces and punctuation pass; markup, quotes, brackets and backslashes never do, and there must be a letter.
	if (!name || [...name].length > CITY_NAME_MAX_CHARS || !/^[\p{L}\p{M}\p{N}\p{Zs}\p{P}]+$/u.test(name) || /[<>{}[\]`"\\|]/.test(name) || !/\p{L}/u.test(name)) refuse();
	// An ISO code, or empty for a looked-up place whose name already carries its country.
	const country = typeof o.country === 'string' && /^([A-Z]{2})?$/.test(o.country) ? o.country : refuse();
	const lines = list(o.lines, CITY_MAX_LINES).map((x) => {
		const l = exact(x, ['planet', 'kind', 'km', 'side']);
		const km = num(l.km, 0, 700);
		if (!Number.isInteger(km)) refuse();
		return { planet: oneOf(l.planet, MAP_PLANETS), kind: oneOf(l.kind, LINE_KINDS), km, side: oneOf(l.side, ['east', 'west'] as const) };
	});
	return { name, country, lines };
}

function parse(v: unknown): ReadingRequest {
	const mode = (v as Obj | null)?.mode;
	if (mode === 'single') {
		// `marks`: the chart is a saved person's, and the site shows their name where the text mentions them.
		const withMarks = typeof v === 'object' && v !== null && 'marks' in v;
		const o = exact(v, withMarks ? ['mode', 'topic', 'locale', 'chart', 'marks'] : ['mode', 'topic', 'locale', 'chart']);
		if (withMarks && o.marks !== true) refuse();
		return {
			...(withMarks ? { marks: true as const } : {}),
			mode,
			topic: oneOf<ReadingTopic>(o.topic, READING_TOPICS),
			locale: isLocale(o.locale as string) ? (o.locale as ReadingRequest['locale']) : refuse(),
			chart: chart(o.chart)
		};
	}
	if (mode === 'pair') {
		// `marks`: the site asks for the two people's names to be marked in the text (it shows saved names there).
		const withMarks = typeof v === 'object' && v !== null && 'marks' in v;
		const o = exact(v, withMarks ? ['mode', 'topic', 'locale', 'a', 'b', 'cross', 'marks'] : ['mode', 'topic', 'locale', 'a', 'b', 'cross']);
		if (withMarks && o.marks !== true) refuse();
		return {
			...(withMarks ? { marks: true as const } : {}),
			mode,
			topic: oneOf<PairTopic>(o.topic, PAIR_TOPICS),
			locale: isLocale(o.locale as string) ? (o.locale as ReadingRequest['locale']) : refuse(),
			a: chart(o.a),
			b: chart(o.b),
			cross: list(o.cross, SYNASTRY_BODIES.length ** 2).map(crossAspect)
		};
	}
	if (mode === 'question') {
		// `marks`: the chart is a saved person's, as for a single reading.
		const withMarks = typeof v === 'object' && v !== null && 'marks' in v;
		const o = exact(v, withMarks ? ['mode', 'locale', 'chart', 'question', 'marks'] : ['mode', 'locale', 'chart', 'question']);
		if (withMarks && o.marks !== true) refuse();
		return {
			...(withMarks ? { marks: true as const } : {}),
			mode,
			locale: isLocale(o.locale as string) ? (o.locale as ReadingRequest['locale']) : refuse(),
			chart: chart(o.chart),
			question: question(o.question)
		};
	}
	if (mode === 'vedic') {
		const o = exact(v, ['mode', 'topic', 'locale', 'chart']);
		return { mode, topic: oneOf<ReadingTopic>(o.topic, READING_TOPICS), locale: isLocale(o.locale as string) ? (o.locale as ReadingRequest['locale']) : refuse(), chart: vedicChart(o.chart) };
	}
	if (mode === 'city') {
		const o = exact(v, ['mode', 'topic', 'locale', 'chart', 'city']);
		return { mode, topic: oneOf<ThemeKey>(o.topic, THEME_KEYS), locale: isLocale(o.locale as string) ? (o.locale as ReadingRequest['locale']) : refuse(), chart: chart(o.chart), city: city(o.city) };
	}
	if (mode === 'sky') {
		const o = exact(v, ['mode', 'topic', 'locale', 'chart', 'sky']);
		const c = chart(o.chart);
		return { mode, topic: oneOf<SkyTopic>(o.topic, SKY_TOPICS), locale: isLocale(o.locale as string) ? (o.locale as ReadingRequest['locale']) : refuse(), chart: c, sky: skyPart(o.sky, c.timeKnown) };
	}
	if (mode === 'year') {
		const withSession = Object.prototype.hasOwnProperty.call(v, 'session');
		const o = exact(v, withSession ? ['mode', 'locale', 'chart', 'year', 'session'] : ['mode', 'locale', 'chart', 'year']);
		const c = chart(o.chart);
		const req = { mode: 'year' as const, locale: isLocale(o.locale as string) ? (o.locale as ReadingRequest['locale']) : refuse(), chart: c, year: yearPart(o.year, c.timeKnown) };
		if (!withSession) return req;
		return { ...req, session: typeof o.session === 'string' && YEAR_SESSION.test(o.session) ? o.session : refuse() };
	}
	return refuse();
}

/** The request rebuilt from its checked fields only, or null when anything about it is off. */
export function parseReadingRequest(v: unknown): ReadingRequest | null {
	try {
		return parse(v);
	} catch (e) {
		if (e instanceof Refused) return null;
		throw e;
	}
}
