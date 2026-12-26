// Contacts between the sky of a moment and a birth chart: every body of the sky, the Moon and the angles too, where
// transits.ts follows the slow planets over time. Both charts must use the same zodiac.
import { ASPECT_ANGLES, isApplying, separation } from './aspects';
import { SYNASTRY_BODIES } from './synastry';
import type { AspectType, BodyId, Chart } from './types';

/** Wide on purpose, in degrees and the same for every pair: whoever reads the contacts narrows it. */
export const CONTACT_ORB = 5;

export interface SkyContact {
	sky: BodyId;
	natal: BodyId;
	type: AspectType;
	orb: number;
	/** The sky is still moving towards the exact contact; the birth chart stands still. */
	applying: boolean;
}

/**
 * Every contact within CONTACT_ORB, closest first. Without a birth time the birth Moon (off by up to 7°) is left out, as
 * in transits; the angles are not in such a chart at all.
 */
export function skyContacts(sky: Chart, natal: Chart): SkyContact[] {
	const inUse = (chart: Chart) => chart.points.filter((p) => SYNASTRY_BODIES.includes(p.id));
	const targets = inUse(natal)
		.filter((p) => natal.input.timeKnown || p.id !== 'moon')
		.map((p) => ({ ...p, speed: 0 }));
	const out: SkyContact[] = [];
	for (const p of inUse(sky)) {
		for (const q of targets) {
			const sep = separation(p.lon, q.lon);
			for (const [type, angle] of ASPECT_ANGLES) {
				const orb = Math.abs(sep - angle);
				if (orb > CONTACT_ORB) continue;
				out.push({ sky: p.id, natal: q.id, type, orb, applying: isApplying(p, q, angle) });
				break;
			}
		}
	}
	return out.sort((x, y) => x.orb - y.orb);
}
