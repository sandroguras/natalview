import { ASPECT_ANGLES, separation } from './aspects';
import type { BodyId, Chart } from './types';

export type PatternKind =
	| 'grandTrine'
	| 'tSquare'
	| 'grandCross'
	| 'yod'
	| 'kite'
	| 'mysticRectangle'
	| 'pentagram'
	| 'hexagram'
	| 'minorTrine'
	| 'cradle'
	| 'hammer'
	| 'boomerang'
	| 'wedge';

export interface PatternEdge {
	/** Earlier in chart order than `b`. */
	a: BodyId;
	b: BodyId;
	/** The exact angle of the link, in degrees. */
	angle: number;
	orb: number;
}

export interface Pattern {
	/** The kind and its members in chart order: the same figure keeps its id whatever the input order or orbs. */
	id: string;
	kind: PatternKind;
	/** In chart order, not around the figure. */
	bodies: BodyId[];
	/** Every link the figure needs, in chart order. */
	edges: PatternEdge[];
}

/** The bodies that can form a pattern, in chart order. */
const PLANETS: BodyId[] = [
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

/** Angles the chart has no aspects for: quintile, biquintile, quincunx and sesquisquare. */
const MINOR_ANGLES = [72, 144, 150, 135];

/** The gap between the two sides of a boomerang and its fourth planet. It is not a link. */
const SEMISEXTILE = 30;

/**
 * Each figure as exact places on the wheel. Every pair of places must be linked at the angle between them, apart from
 * the two 30° gaps of the boomerang:
 *
 * - hexagram: 6 sextiles, 6 trines, 3 oppositions
 * - pentagram: 5 quintiles, 5 biquintiles
 * - grandCross: 4 squares, 2 oppositions
 * - kite: 3 trines, 2 sextiles, 1 opposition
 * - mysticRectangle: 2 oppositions, 2 trines, 2 sextiles
 * - cradle: 3 sextiles in a row, 2 trines, 1 opposition
 * - boomerang: 1 sextile, 2 quincunxes, 1 opposition to the apex
 * - grandTrine: 3 trines
 * - tSquare: 2 squares, 1 opposition
 * - yod: 1 sextile, 2 quincunxes
 * - hammer: 1 square, 2 sesquisquares
 * - wedge: 1 opposition, 1 trine, 1 sextile
 * - minorTrine: 1 trine, 2 sextiles
 *
 * The order here is the order of the results.
 */
const SHAPES: [PatternKind, number[]][] = [
	['hexagram', [0, 60, 120, 180, 240, 300]],
	['pentagram', [0, 72, 144, 216, 288]],
	['grandCross', [0, 90, 180, 270]],
	['kite', [0, 120, 240, 180]],
	['mysticRectangle', [0, 60, 180, 240]],
	['cradle', [0, 60, 120, 180]],
	['boomerang', [0, 60, 210, 30]],
	['grandTrine', [0, 120, 240]],
	['tSquare', [0, 90, 180]],
	['yod', [0, 60, 210]],
	['hammer', [0, 90, 225]],
	['wedge', [0, 60, 180]],
	['minorTrine', [0, 60, 120]]
];

/** Keeps a link that sits exactly on the minor orb when the longitudes carry rounding noise. */
const EPSILON = 1e-9;

/** Orbs by angle, then by pair (see `pair`). No entry means no link. */
type Links = Map<number, Map<number, number>>;

const pair = (i: number, j: number) => Math.min(i, j) * PLANETS.length + Math.max(i, j);

/** The turn from one longitude to another, -180..180. */
const signed = (degrees: number) => (((degrees % 360) + 540) % 360) - 180;

function longitudes(chart: Chart): (number | undefined)[] {
	return PLANETS.map((id) => chart.points.find((p) => p.id === id)?.lon);
}

/**
 * Major links come from the chart's own aspects, so its disabled aspects and custom orbs hold here too. Minor links are
 * measured separately: a major orb wide enough to reach 72° or 135° doesn't hide an exact minor angle.
 */
function findLinks(chart: Chart, lons: (number | undefined)[], minorOrb: number): Links {
	const links: Links = new Map();
	const add = (angle: number, i: number, j: number, orb: number) => {
		const orbs = links.get(angle) ?? new Map<number, number>();
		const key = pair(i, j);
		if (orb < (orbs.get(key) ?? Infinity)) orbs.set(key, orb);
		links.set(angle, orbs);
	};

	const angleOf = new Map(ASPECT_ANGLES);
	for (const { a, b, type, orb } of chart.aspects) {
		const i = PLANETS.indexOf(a);
		const j = PLANETS.indexOf(b);
		const angle = angleOf.get(type);
		if (i < 0 || j < 0 || i === j || angle === undefined) continue;
		if (lons[i] === undefined || lons[j] === undefined) continue;
		add(angle, i, j, orb);
	}

	// 0 turns the minor angles off, exact ones included.
	if (!(minorOrb > 0)) return links;
	for (let i = 0; i < PLANETS.length; i++) {
		for (let j = i + 1; j < PLANETS.length; j++) {
			const x = lons[i];
			const y = lons[j];
			if (x === undefined || y === undefined) continue;
			for (const angle of MINOR_ANGLES) {
				const orb = Math.abs(separation(x, y) - angle);
				if (orb <= minorOrb + EPSILON) add(angle, i, j, orb);
			}
		}
	}
	return links;
}

interface Match {
	/** Planet indices, ascending. */
	members: number[];
	edges: PatternEdge[];
	/** Sum of the orbs. */
	looseness: number;
}

/** Every set of planets that fits the places, once each and with its tightest fit. */
function fit(places: number[], lons: (number | undefined)[], links: Links): Match[] {
	const found = new Map<string, Match>();

	function record(seats: number[]) {
		const edges: { key: number; edge: PatternEdge }[] = [];
		for (let r = 1; r < seats.length; r++) {
			for (let q = 0; q < r; q++) {
				const angle = separation(places[r], places[q]);
				if (angle === SEMISEXTILE) continue;
				const key = pair(seats[r], seats[q]);
				const a = PLANETS[Math.min(seats[r], seats[q])];
				const b = PLANETS[Math.max(seats[r], seats[q])];
				edges.push({ key, edge: { a, b, angle, orb: links.get(angle)?.get(key) ?? 0 } });
			}
		}
		const members = [...seats].sort((x, y) => x - y);
		const looseness = edges.reduce((sum, { edge }) => sum + edge.orb, 0);
		const id = members.join();
		if (looseness >= (found.get(id)?.looseness ?? Infinity)) return;
		found.set(id, { members, edges: edges.sort((x, y) => x.key - y.key).map(({ edge }) => edge), looseness });
	}

	/**
	 * Whether a planet can take the next place beside those already seated. Besides being linked, each pair must turn the
	 * same way round the wheel as its places do. Without this, wide orbs let a figure fold: 0°, 80° and 160° are three
	 * trines under a 45° orb, but they never close a triangle. An opposition reads the same in both directions.
	 */
	function sits(planet: number, seats: number[], direction: number): boolean {
		const lon = lons[planet];
		if (lon === undefined || seats.includes(planet)) return false;
		return seats.every((other, q) => {
			const from = lons[other];
			const turn = places[seats.length] - places[q];
			const angle = separation(turn, 0);
			if (from === undefined) return false;
			if (angle === SEMISEXTILE) return true;
			if (!links.get(angle)?.has(pair(planet, other))) return false;
			return angle === 180 || direction * signed(lon - from) * signed(turn) > 0;
		});
	}

	function seat(seats: number[], direction: number) {
		if (seats.length === places.length) {
			record(seats);
			return;
		}
		for (let planet = 0; planet < PLANETS.length; planet++) {
			if (sits(planet, seats, direction)) seat([...seats, planet], direction);
		}
	}

	// Both ways round, since a wedge is not its own mirror image.
	seat([], 1);
	seat([], -1);
	// Indices are single digits, so text order is chart order.
	return [...found].sort(([x], [y]) => (x < y ? -1 : 1)).map(([, match]) => match);
}

/**
 * The aspect patterns among the ten planets, Sun to Pluto. `minorOrb` is the widest orb in degrees for the minor
 * angles; 0 leaves them out. Smaller figures inside larger ones are listed as well (a kite's grand trine, a boomerang's
 * yod), except the T-squares that make up a grand cross.
 */
export function findPatterns(chart: Chart, minorOrb = 2): Pattern[] {
	const lons = longitudes(chart);
	const links = findLinks(chart, lons, minorOrb);
	const crosses: number[][] = [];
	const out: Pattern[] = [];
	for (const [kind, places] of SHAPES) {
		for (const { members, edges } of fit(places, lons, links)) {
			if (kind === 'grandCross') crosses.push(members);
			if (kind === 'tSquare' && crosses.some((cross) => members.every((m) => cross.includes(m)))) continue;
			const bodies = members.map((m) => PLANETS[m]);
			out.push({ id: `${kind}:${bodies.join('-')}`, kind, bodies, edges });
		}
	}
	return out;
}
