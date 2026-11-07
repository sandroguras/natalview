import { ASPECT_ANGLES, orbLimit, separation, SYNASTRY_ORBS } from './aspects';
import type { AspectType, BodyId, Chart } from './types';

export interface CrossAspect {
	a: BodyId;
	b: BodyId;
	type: AspectType;
	orb: number;
	/** True when the contact involves the Moon of a chart whose birth time is unknown. */
	approx: boolean;
}

export const SYNASTRY_BODIES: BodyId[] = [
	'sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'node', 'asc', 'mc'
];
const GENERATIONAL = new Set<BodyId>(['uranus', 'neptune', 'pluto']);

/** Aspects from a body of chart A to a body of chart B, closest first. */
export function findCrossAspects(a: Chart, b: Chart): CrossAspect[] {
	const out: CrossAspect[] = [];
	for (const p of a.points) {
		if (!SYNASTRY_BODIES.includes(p.id)) continue;
		for (const q of b.points) {
			if (!SYNASTRY_BODIES.includes(q.id)) continue;
			if (GENERATIONAL.has(p.id) && GENERATIONAL.has(q.id)) continue;
			const sep = separation(p.lon, q.lon);
			for (const [type, angle] of ASPECT_ANGLES) {
				const orb = Math.abs(sep - angle);
				if (orb > orbLimit(p.id, q.id, type, SYNASTRY_ORBS)) continue;
				const approx =
					(p.id === 'moon' && !a.input.timeKnown) || (q.id === 'moon' && !b.input.timeKnown);
				out.push({ a: p.id, b: q.id, type, orb, approx });
				break;
			}
		}
	}
	return out.sort((x, y) => x.orb - y.orb);
}
