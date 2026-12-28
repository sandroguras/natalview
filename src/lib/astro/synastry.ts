import { ASPECT_ANGLES, orbLimit, separation, SYNASTRY_ORBS } from './aspects';
import { ASTEROIDS, type AspectType, type BodyId, type Chart } from './types';

export interface CrossAspect {
	a: BodyId;
	b: BodyId;
	type: AspectType;
	orb: number;
	/** True when the contact involves the Moon of a chart whose birth time is unknown. */
	approx: boolean;
}

/** The bodies compared between two standard charts; each pair of them has a text (content/synastry). */
export const SYNASTRY_BODIES: BodyId[] = [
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
	'asc',
	'mc'
];
/** Every body that can be compared: the asteroids join in when a chart has them. */
export const CROSS_BODIES: BodyId[] = [...SYNASTRY_BODIES, ...ASTEROIDS];
const GENERATIONAL = new Set<BodyId>(['uranus', 'neptune', 'pluto']);

/** Aspects from a body of chart A to a body of chart B, closest first. A's advanced settings govern both charts. */
export function findCrossAspects(a: Chart, b: Chart): CrossAspect[] {
	const advanced = a.input.settings.advanced;
	const out: CrossAspect[] = [];
	for (const p of a.points) {
		if (!CROSS_BODIES.includes(p.id)) continue;
		for (const q of b.points) {
			if (!CROSS_BODIES.includes(q.id)) continue;
			if (GENERATIONAL.has(p.id) && GENERATIONAL.has(q.id)) continue;
			const sep = separation(p.lon, q.lon);
			for (const [type, angle] of ASPECT_ANGLES) {
				const orb = Math.abs(sep - angle);
				if (orb > orbLimit(p.id, q.id, type, SYNASTRY_ORBS, advanced)) continue;
				const approx = (p.id === 'moon' && !a.input.timeKnown) || (q.id === 'moon' && !b.input.timeKnown);
				out.push({ a: p.id, b: q.id, type, orb, approx });
				break;
			}
		}
	}
	return out.sort((x, y) => x.orb - y.orb);
}
