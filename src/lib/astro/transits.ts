// Transits: where the sky of a chosen moment stands against a birth chart. Page-free, so the calendar file can
// reuse it. Both sides are in the chart's own zodiac: a sidereal chart compares sidereal with sidereal, each position
// with the ayanamsa of its own moment, as sidereal and Vedic astrology do.
import { separation } from './aspects';
import { houseOf } from './chart';
import { bodyPosition, positionsFor } from './ephemeris';
import type { AspectType, Chart, Zodiac } from './types';

export type RingBody =
	'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto';
export const RING_BODIES: readonly RingBody[] = [
	'sun',
	'moon',
	'mercury',
	'venus',
	'mars',
	'jupiter',
	'saturn',
	'uranus',
	'neptune',
	'pluto'
];

/** The slow planets: their contacts last weeks to years, so they are the ones listed and drawn on the timeline. */
export type TransitBody = 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto';
export const TRANSIT_BODIES: readonly TransitBody[] = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
export const TRANSIT_ORBS: Record<TransitBody, number> = {
	jupiter: 2,
	saturn: 2,
	uranus: 1.5,
	neptune: 1.5,
	pluto: 1.5
};

export type NatalTarget = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'asc' | 'mc';
const TARGETS: readonly NatalTarget[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'asc', 'mc'];

/** The date slider's range, in days from the visitor's current moment. */
export const SKY_MIN_DAY = -365;
export const SKY_MAX_DAY = 730;

const ASPECT_ANGLE: Record<AspectType, number> = {
	conjunction: 0,
	sextile: 60,
	square: 90,
	trine: 120,
	opposition: 180
};
const ASPECTS = Object.keys(ASPECT_ANGLE) as AspectType[];

/** A pass below this orb counts as exact (a retrograde station may turn just short of the exact degree). */
const EXACT_BELOW = 0.3;
/** Passes of one transit closer than this (a retrograde loop) are one span. */
const JOIN_DAYS = 220;
/**
 * Sampling step per planet, in days. Each is well under the time the planet needs to cross its orb (Jupiter moves up to
 * about 0.25° a day, Saturn 0.13°, the outer three under 0.07°), and every edge and minimum is refined afterwards.
 */
const STEP_DAYS: Record<TransitBody, number> = { jupiter: 2, saturn: 3, uranus: 5, neptune: 5, pluto: 5 };
/** Orb crossings are found to the hour and exact moments to a quarter of an hour: the page shows days. */
const EDGE_PRECISION = 1 / 24;
const EXACT_PRECISION = 1 / 96;

export interface SkyPoint {
	id: RingBody;
	lon: number;
	retrograde: boolean;
}

/** One transit to one natal point by one aspect, over the days it is within orb. Moments are Julian Days (UT). */
export interface TransitSpan {
	transit: TransitBody;
	natal: NatalTarget;
	type: AspectType;
	start: number;
	end: number;
	/** The moments the orb comes nearest to zero (below 0.3°), in order. */
	exact: number[];
}

export interface ActiveTransit extends TransitSpan {
	orb: number;
	applying: boolean;
	/** 1 when exact, 0 at the edge of the orb. */
	closeness: number;
}

type Contact = Pick<TransitSpan, 'transit' | 'natal' | 'type'>;

/** The ten planets of the ring at a moment, in RING_BODIES order. */
export function skyAt(jdUT: number, zodiac: Zodiac): SkyPoint[] {
	return RING_BODIES.map((id) => {
		const { lon, speed } = bodyPosition(jdUT, id, zodiac);
		return { id, lon, retrograde: speed < 0 };
	});
}

/** The natal points transits are measured to. Without a birth time the Moon (off by up to 7°) and the angles are left out. */
export function natalTargets(chart: Chart): { id: NatalTarget; lon: number }[] {
	return TARGETS.filter((id) => chart.input.timeKnown || (id !== 'moon' && id !== 'asc' && id !== 'mc')).flatMap(
		(id) => {
			const p = chart.points.find((x) => x.id === id);
			return p ? [{ id, lon: p.lon }] : [];
		}
	);
}

const orbOf = (tLon: number, nLon: number, type: AspectType) => Math.abs(separation(tLon, nLon) - ASPECT_ANGLE[type]);
const natalLon = (chart: Chart, id: NatalTarget) => chart.points.find((p) => p.id === id)!.lon;

/** How far a contact is from exact at a moment, in degrees. */
export function orbAt(chart: Chart, t: Contact, jdUT: number): number {
	return orbOf(bodyPosition(jdUT, t.transit, chart.input.settings.zodiac).lon, natalLon(chart, t.natal), t.type);
}

/** The moment between `out` and `inside` where the orb crosses the limit, to the hour. */
function edge(f: (jd: number) => number, limit: number, out: number, inside: number): number {
	while (Math.abs(inside - out) > EDGE_PRECISION) {
		const mid = (out + inside) / 2;
		if (f(mid) <= limit) inside = mid;
		else out = mid;
	}
	return inside;
}

/** The moment of the smallest orb between a and b (golden-section search, to a quarter of an hour). */
function minimum(f: (jd: number) => number, a: number, b: number): number {
	const g = (Math.sqrt(5) - 1) / 2;
	let c = b - g * (b - a);
	let d = a + g * (b - a);
	let fc = f(c);
	let fd = f(d);
	while (b - a > EXACT_PRECISION) {
		if (fc < fd) {
			b = d;
			d = c;
			fd = fc;
			c = b - g * (b - a);
			fc = f(c);
		} else {
			a = c;
			c = d;
			fc = fd;
			d = a + g * (b - a);
			fd = f(d);
		}
	}
	return (a + b) / 2;
}

/** Every slow transit to the chart between two moments, passes of a retrograde loop joined into one span. */
export function transitSpans(chart: Chart, fromJd: number, toJd: number): TransitSpan[] {
	const zodiac = chart.input.settings.zodiac;
	const targets = natalTargets(chart);
	const position = positionsFor(fromJd, toJd);
	const out: TransitSpan[] = [];

	for (const transit of TRANSIT_BODIES) {
		const step = STEP_DAYS[transit];
		const n = Math.floor((toJd - fromJd) / step) + 1;
		const jds = Array.from({ length: n }, (_, i) => fromJd + i * step);
		const lons = jds.map((jd) => position(jd, transit, zodiac).lon);
		const limit = TRANSIT_ORBS[transit];
		for (const target of targets) {
			for (const type of ASPECTS) {
				const orbs = lons.map((l) => orbOf(l, target.lon, type));
				if (!orbs.some((o) => o <= limit)) continue;
				const f = (jd: number) => orbOf(position(jd, transit, zodiac).lon, target.lon, type);

				const passes: { start: number; end: number; exact: number[] }[] = [];
				let i = 0;
				while (i < n) {
					if (orbs[i] > limit) {
						i++;
						continue;
					}
					const first = i;
					while (i + 1 < n && orbs[i + 1] <= limit) i++;
					const last = i;
					const start = first === 0 ? jds[0] : edge(f, limit, jds[first - 1], jds[first]);
					const end = last === n - 1 ? jds[n - 1] : edge(f, limit, jds[last + 1], jds[last]);
					const exact: number[] = [];
					for (let k = Math.max(first, 1); k <= Math.min(last, n - 2); k++) {
						if (orbs[k] <= orbs[k - 1] && orbs[k] < orbs[k + 1]) {
							const x = minimum(f, jds[k - 1], jds[k + 1]);
							if (f(x) < EXACT_BELOW) exact.push(x);
						}
					}
					passes.push({ start, end, exact });
					i++;
				}

				let span: TransitSpan | null = null;
				for (const p of passes) {
					if (span && p.start - span.end < JOIN_DAYS) {
						span.end = p.end;
						span.exact.push(...p.exact);
					} else {
						if (span) out.push(span);
						span = { transit, natal: target.id, type, start: p.start, end: p.end, exact: [...p.exact] };
					}
				}
				if (span) out.push(span);
			}
		}
	}
	return out;
}

/** The spans in orb at a moment, the closest (relative to their orb) first. */
export function activeTransits(chart: Chart, spans: TransitSpan[], jdUT: number): ActiveTransit[] {
	return spans
		.filter((s) => s.start <= jdUT && jdUT <= s.end)
		.map((s) => {
			const limit = TRANSIT_ORBS[s.transit];
			const orb = orbAt(chart, s, jdUT);
			return {
				...s,
				orb,
				applying: orbAt(chart, s, jdUT + 1 / 24) < orb,
				closeness: Math.min(1, Math.max(0, 1 - orb / limit))
			};
		})
		.filter((a) => a.orb <= TRANSIT_ORBS[a.transit])
		.sort((a, b) => a.orb / TRANSIT_ORBS[a.transit] - b.orb / TRANSIT_ORBS[b.transit]);
}

/** The transit Moon's sign, and the natal house it passes through (null without a birth time). */
export function moonAt(chart: Chart, jdUT: number): { sign: number; house: number | null } {
	const lon = bodyPosition(jdUT, 'moon', chart.input.settings.zodiac).lon;
	return { sign: Math.floor(lon / 30) % 12, house: chart.cusps ? houseOf(lon, chart.cusps) : null };
}
