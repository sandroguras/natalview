// The Planet Rose: eight years of the Earth and one planet around the Sun, with the moments they come closest to each
// other. Calculated on the device: nothing here is sent or logged.
import { SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import type { Planet } from '$lib/astro/electionTypes';
import { heliocentricState } from '$lib/astro/ephemeris';

export type RosePlanet = Exclude<Planet, 'sun' | 'moon'>;

export interface RosePoint {
	/** Julian Day (UT). */
	jd: number;
	/** The Earth from the Sun: x, y, z in AU, in the tropical ecliptic of date. */
	earth: [number, number, number];
	/** The planet from the Sun, in the same frame at the same moment. */
	body: [number, number, number];
	/** The distance between the two, in AU. */
	au: number;
}

/** Eight years, in days. */
export const ROSE_DAYS = 2922;
const STEP = 2;
/** About a second, in days. */
const PRECISION = 1e-5;

/** The point, and how fast the distance changes there, in AU per day. */
function stateAt(jd: number, planet: RosePlanet): { point: RosePoint; rate: number } {
	const earth = heliocentricState(jd, 'earth');
	const body = heliocentricState(jd, planet);
	const [x, y, z] = body.position.map((value, i) => value - earth.position[i]);
	const [vx, vy, vz] = body.velocity.map((value, i) => value - earth.velocity[i]);
	const au = Math.hypot(x, y, z);
	const rate = (x * vx + y * vy + z * vz) / au;
	if (!Number.isFinite(au) || !Number.isFinite(rate)) throw new Error(`No position for ${planet}`);
	return { point: { jd, earth: earth.position, body: body.position, au }, rate };
}

function checkRange(first: number, last: number): void {
	if (!Number.isFinite(first) || !Number.isFinite(last))
		throw new TypeError('The moment must be a finite Julian Day');
	if (first < SKY_FROM || last >= SKY_UNTIL) throw new RangeError('The moment is outside the range of the ephemeris');
}

/**
 * Where the Earth and the planet are at one moment, and how far apart. Throws when the moment is not finite or is
 * outside [SKY_FROM, SKY_UNTIL). Needs `initEphemeris()` first.
 */
export function rosePoint(jd: number, planet: RosePlanet): RosePoint {
	checkRange(jd, jd);
	return stateAt(jd, planet).point;
}

/**
 * A point every two days from `start` to exactly 2922 days later, both included, and every closest approach between
 * them, in order and found to about a second. An end of the interval is not a closest approach unless the distance
 * turns there. Throws when `start` is not finite or any part of the interval is outside [SKY_FROM, SKY_UNTIL).
 */
export function roseData(start: number, planet: RosePlanet): { samples: RosePoint[]; hits: RosePoint[] } {
	checkRange(start, start + ROSE_DAYS);

	const states = Array.from({ length: ROSE_DAYS / STEP + 1 }, (_, k) => stateAt(start + k * STEP, planet));
	const hits: RosePoint[] = [];
	for (let k = 1; k < states.length; k++) {
		// The distance is least where it stops shrinking. Its rate shows that inside a single step, so nothing outside
		// the interval is needed, and is far sharper than the distance itself, which is flat there.
		if (states[k - 1].rate >= 0 || states[k].rate < 0) continue;
		let from = states[k - 1].point.jd;
		let to = states[k].point.jd;
		while (to - from > PRECISION) {
			const mid = (from + to) / 2;
			if (stateAt(mid, planet).rate < 0) from = mid;
			else to = mid;
		}
		hits.push(stateAt((from + to) / 2, planet).point);
	}
	return { samples: states.map(({ point }) => point), hits };
}
