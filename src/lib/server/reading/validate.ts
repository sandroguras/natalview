// The reading endpoint takes a chart, never free text: anything that is not exactly the shape the page sends is refused.
import { SYNASTRY_BODIES, type CrossAspect } from '$lib/astro/synastry';
import { ROW_ORDER, type Aspect, type AspectType, type BodyId, type ChartSettings, type HouseSystem } from '$lib/astro/types';
import { PAIR_TOPICS, type PairTopic } from '$lib/content/pair';
import { isLocale } from '$lib/i18n/locales';
import { READING_TOPICS, type ChartPayload, type ReadingRequest, type ReadingTopic } from '$lib/reading/types';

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

function parse(v: unknown): ReadingRequest {
	const mode = (v as Obj | null)?.mode;
	if (mode === 'single') {
		const o = exact(v, ['mode', 'topic', 'locale', 'chart']);
		return { mode, topic: oneOf<ReadingTopic>(o.topic, READING_TOPICS), locale: isLocale(o.locale as string) ? (o.locale as ReadingRequest['locale']) : refuse(), chart: chart(o.chart) };
	}
	if (mode === 'pair') {
		const o = exact(v, ['mode', 'topic', 'locale', 'a', 'b', 'cross']);
		return {
			mode,
			topic: oneOf<PairTopic>(o.topic, PAIR_TOPICS),
			locale: isLocale(o.locale as string) ? (o.locale as ReadingRequest['locale']) : refuse(),
			a: chart(o.a),
			b: chart(o.b),
			cross: list(o.cross, SYNASTRY_BODIES.length ** 2).map(crossAspect)
		};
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
