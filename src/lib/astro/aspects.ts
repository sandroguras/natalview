import {
	ALL_BODIES,
	ASTEROIDS,
	type AdvancedSettings,
	type Aspect,
	type AspectType,
	type BodyId,
	type Point
} from './types';

export const ASPECT_ANGLES: [AspectType, number][] = [
	['conjunction', 0],
	['sextile', 60],
	['square', 90],
	['trine', 120],
	['opposition', 180]
];
const POINTS = new Set<BodyId>(['node', 'lilith', 'chiron', ...ASTEROIDS, 'fortune', 'vertex', 'asc', 'mc']);
const LUMINARIES = new Set<BodyId>(['sun', 'moon']);
/** Columns: luminary, planet, point. Point wins over luminary. */
export type OrbTable = Record<AspectType, [number, number, number]>;
const ORBS: OrbTable = {
	conjunction: [10, 8, 5],
	opposition: [10, 8, 5],
	trine: [8, 7, 5],
	square: [8, 7, 5],
	sextile: [6, 5, 3]
};

/** Tighter orbs for contacts between two people. */
export const SYNASTRY_ORBS: OrbTable = {
	conjunction: [6, 5, 3],
	opposition: [6, 5, 3],
	trine: [5, 4, 3],
	square: [5, 4, 3],
	sextile: [4, 3, 2]
};

/** Bodies whose aspects are drawn as lines on the wheel. */
export const WHEEL_ASPECT_BODIES: BodyId[] = [
	'sun',
	'moon',
	'mercury',
	'venus',
	'mars',
	'jupiter',
	'saturn',
	'uranus',
	'neptune',
	'pluto',
	'node',
	'lilith',
	'chiron',
	...ASTEROIDS
];

/**
 * The widest orb that still counts, in degrees. An orb set by hand replaces the table's for every pair of bodies;
 * a disabled aspect gives -1, which no orb is within, not even an exact one.
 */
export function orbLimit(
	a: BodyId,
	b: BodyId,
	type: AspectType,
	table: OrbTable = ORBS,
	advanced?: AdvancedSettings
): number {
	if (advanced?.disabled.includes(type)) return -1;
	const own = advanced?.orbs[type];
	if (own !== undefined) return own;
	const column = POINTS.has(a) || POINTS.has(b) ? 2 : LUMINARIES.has(a) || LUMINARIES.has(b) ? 0 : 1;
	return table[type][column];
}

export const separation = (x: number, y: number) => {
	const d = Math.abs(x - y) % 360;
	return d > 180 ? 360 - d : d;
};

/**
 * Whether the orb is shrinking right now, read from the two speeds rather than from a step forward in time: the ASC
 * and MC turn about 1° every 4 minutes, so any step long enough to matter would carry them past a tight aspect.
 * An exact aspect counts as separating.
 */
function isApplying(p: Point, q: Point, angle: number): boolean {
	const d = ((((p.lon - q.lon) % 360) + 540) % 360) - 180; // signed, -180..180
	const separationRate = Math.sign(d) * (p.speed - q.speed);
	return Math.sign(Math.abs(d) - angle) * separationRate < 0;
}

export function findAspects(points: Point[], advanced?: AdvancedSettings): Aspect[] {
	const ordered = [...points].sort((p, q) => ALL_BODIES.indexOf(p.id) - ALL_BODIES.indexOf(q.id));
	const out: Aspect[] = [];
	for (let i = 0; i < ordered.length; i++) {
		for (let j = i + 1; j < ordered.length; j++) {
			const p = ordered[i];
			const q = ordered[j];
			const sep = separation(p.lon, q.lon);
			for (const [type, angle] of ASPECT_ANGLES) {
				const orb = Math.abs(sep - angle);
				if (orb > orbLimit(p.id, q.id, type, ORBS, advanced)) continue;
				out.push({ a: p.id, b: q.id, type, orb, applying: isApplying(p, q, angle) });
				break;
			}
		}
	}
	return out;
}
