import { ASPECT_ANGLES, separation } from '$lib/astro/aspects';
import { PLANETS } from '$lib/astro/electionTypes';
import type { AdvancedSettings, AspectType, BodyId, Chart } from '$lib/astro/types';

export interface TimingContact {
	moving: BodyId;
	natal: BodyId;
	type: AspectType;
	/** Degrees from exact, never negative. */
	orb: number;
}

/** One degree for every pair, unless the natal chart sets its own orb. */
export function timingLimits(advanced?: AdvancedSettings) {
	return ASPECT_ANGLES.map(([type, angle]) => ({
		type,
		angle,
		limit: advanced?.disabled.includes(type) ? -1 : (advanced?.orbs[type] ?? 1)
	}));
}
const ANGLES: readonly BodyId[] = ['asc', 'mc'];

/**
 * Major aspects from the ten moving planets to the natal planets and angles, closest first. The natal chart's advanced
 * settings govern. Equal orbs keep chart order: by moving planet, then by natal point.
 */
export function timingContacts(natal: Chart, moving: Chart): TimingContact[] {
	const { timeKnown, settings } = natal.input;
	const targets: readonly BodyId[] = timeKnown ? [...PLANETS, ...ANGLES] : PLANETS;
	const movingLons = new Map(moving.points.map((p) => [p.id, p.lon]));
	const natalLons = new Map(natal.points.map((p) => [p.id, p.lon]));
	const limits = timingLimits(settings.advanced);
	const out: TimingContact[] = [];
	for (const m of PLANETS) {
		const movingLon = movingLons.get(m);
		if (movingLon === undefined) continue;
		for (const n of targets) {
			const natalLon = natalLons.get(n);
			if (natalLon === undefined) continue;
			const sep = separation(movingLon, natalLon);
			for (const { type, angle, limit } of limits) {
				const orb = Math.abs(sep - angle);
				if (orb > limit) continue;
				out.push({ moving: m, natal: n, type, orb });
				break;
			}
		}
	}
	return out.sort((x, y) => x.orb - y.orb);
}
