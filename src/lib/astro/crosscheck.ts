import { Body, Ecliptic, EclipticGeoMoon, GeoVector, SetDeltaTFunction, SunPosition } from 'astronomy-engine';
import { bodyPosition, deltaTSeconds } from './ephemeris';

// Both engines must share one ΔT (TT − UT); otherwise their different extrapolations for future dates
// (over a minute by 2100) would show up as a fake Moon mismatch. Astronomy Engine passes days since J2000 UT.
SetDeltaTFunction((ut: number) => deltaTSeconds(ut + 2451545));
import type { BodyId } from './types';

export const CROSSCHECK_TOLERANCE_ARCMIN = 1;

export interface CrossCheckResult {
	ok: boolean;
	worst: BodyId | null;
	diffArcmin: number;
}

type Checked = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto';
const PLANETS: [Checked, Body][] = [
	['mercury', Body.Mercury], ['venus', Body.Venus], ['mars', Body.Mars], ['jupiter', Body.Jupiter],
	['saturn', Body.Saturn], ['uranus', Body.Uranus], ['neptune', Body.Neptune], ['pluto', Body.Pluto]
];

const diffDeg = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/**
 * Recomputes Sun…Pluto with Astronomy Engine (independent formulas) and compares tropical longitudes.
 * `skew` shifts one body's reference position; it exists only so tests can prove a mismatch is caught.
 */
export function crossCheck(jdUT: number, skew?: { body: Checked; degrees: number }): CrossCheckResult {
	const date = new Date((jdUT - 2440587.5) * 86400000);
	const reference: [Checked, number][] = [
		['sun', SunPosition(date).elon],
		['moon', EclipticGeoMoon(date).lon],
		...PLANETS.map(([id, body]): [Checked, number] => [id, Ecliptic(GeoVector(body, date, true)).elon])
	];
	let worst: BodyId | null = null;
	let max = 0;
	for (const [id, lon] of reference) {
		const ref = lon + (skew?.body === id ? skew.degrees : 0);
		const d = diffDeg(bodyPosition(jdUT, id, 'tropical').lon, ref) * 60;
		if (d > max) {
			max = d;
			worst = id;
		}
	}
	const ok = max < CROSSCHECK_TOLERANCE_ARCMIN;
	return { ok, worst: ok ? null : worst, diffArcmin: max };
}
