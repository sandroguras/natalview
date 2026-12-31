// The sky over one place: where the ten planets stand above the horizon, and when the Sun rises and sets.
// Geocentric, like the charts: a body's centre seen from the middle of the Earth, without parallax.
// Calculated on the device: nothing here is sent or logged.
import { SKY_FROM, SKY_UNTIL } from './electionMinutes';
import { PLANETS, type Planet } from './electionTypes';
import { equatorialPosition, siderealTimeDeg } from './ephemeris';

export interface SkyPosition {
	id: Planet;
	/** Degrees above the horizon, geometric: no refraction. */
	altitude: number;
	/** Degrees from north through east, from 0 up to 360. */
	azimuth: number;
}

export interface SolarEvent {
	jd: number;
	rising: boolean;
}

const RAD = Math.PI / 180;
/** Altitude of the Sun's centre at sunrise and sunset: 34′ of refraction and 16′ of the Sun's radius. */
const SUN_ALTITUDE = -0.833;
const SUN_SINE = Math.sin(SUN_ALTITUDE * RAD);
const MAX_SPAN = 5;
/** Days. A power of two, so cell edges are exact and never depend on the requested range. */
const STEP = 1 / 8;
/** Days, about 0.09 s: the shortest day or night that is certain to be found. */
const MIN_CELL = 1e-6;
/** Days, about 1 ms. */
const ROOT_EPS = 1e-8;
/** The last moment asked of the ephemeris, whose range excludes SKY_UNTIL itself. */
const LAST_SAMPLE = SKY_UNTIL - 1e-8;

function checkPlace(lat: number, lon: number) {
	if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon)) {
		throw new RangeError('The place needs valid coordinates');
	}
}

/**
 * Altitude and azimuth of the ten planets at a moment (Julian Day UT) and place (east longitude positive). Empty when
 * the moment is outside the ephemeris' range. Needs `initEphemeris()` first.
 */
export function localSky(jd: number, lat: number, lon: number): SkyPosition[] {
	checkPlace(lat, lon);
	if (!Number.isFinite(jd)) throw new RangeError('The moment must be a finite Julian day');
	if (jd < SKY_FROM || jd >= SKY_UNTIL) return [];

	const localSidereal = siderealTimeDeg(jd) + lon;
	const sinLat = Math.sin(lat * RAD);
	const cosLat = Math.cos(lat * RAD);
	return PLANETS.map((id) => {
		const { ra, dec } = equatorialPosition(jd, id);
		const hourAngle = (localSidereal - ra) * RAD;
		const sinDec = Math.sin(dec * RAD);
		const cosDec = Math.cos(dec * RAD);
		const up = sinLat * sinDec + cosLat * cosDec * Math.cos(hourAngle);
		const north = cosLat * sinDec - sinLat * cosDec * Math.cos(hourAngle);
		const east = -cosDec * Math.sin(hourAngle);
		return {
			id,
			altitude: Math.atan2(up, Math.hypot(north, east)) / RAD,
			azimuth: (Math.atan2(east, north) / RAD + 360) % 360
		};
	});
}

/**
 * The zero of f between a and b, where f changes sign and is at least `slope` steep. Secant steps, with every third
 * one a halving so that the bracket always closes.
 */
function refine(f: (t: number) => number, a: number, fa: number, b: number, fb: number, slope: number): number {
	for (let i = 1; b - a > ROOT_EPS; i++) {
		let x = i % 3 === 0 ? a + (b - a) / 2 : a - (fa * (b - a)) / (fb - fa);
		if (!(x > a && x < b)) x = a + (b - a) / 2;
		const fx = f(x);
		if (Math.abs(fx) <= slope * ROOT_EPS) return x;
		if (fx >= 0 === fb >= 0) {
			b = x;
			fb = fx;
		} else {
			a = x;
			fa = fx;
		}
	}
	return b;
}

/**
 * Sunrises and sunsets in [from, until), in order: the moments the Sun's centre passes 0.833° below the horizon.
 * `rising` tells the direction. Empty through a polar day or night. The range (Julian Days UT) is limited to 5 days,
 * and its parts outside the ephemeris are left out. Neighbouring ranges share no event and lose none. Needs
 * `initEphemeris()` first.
 */
export function solarEvents(from: number, until: number, lat: number, lon: number): SolarEvent[] {
	checkPlace(lat, lon);
	if (!Number.isFinite(from) || !Number.isFinite(until)) throw new RangeError('The range needs finite Julian days');
	if (until < from || until - from > MAX_SPAN + 1e-6) {
		throw new RangeError(`The range must run forward for at most ${MAX_SPAN} days`);
	}
	const first = Math.max(from, SKY_FROM);
	const end = Math.min(until, SKY_UNTIL);
	if (first >= end) return [];

	const sinLat = Math.sin(lat * RAD);
	const cosLat = Math.cos(lat * RAD);
	const height = (t: number) => {
		const { ra, dec } = equatorialPosition(t, 'sun');
		const hourAngle = (siderealTimeDeg(t) + lon - ra) * RAD;
		return sinLat * Math.sin(dec * RAD) + cosLat * Math.cos(dec * RAD) * Math.cos(hourAngle) - SUN_SINE;
	};
	/** Bound on |height″| per day²: (2π)² from the daily turn, and a little for the Sun's own motion. */
	const curvature = 40 * cosLat + 0.01;
	const events: SolarEvent[] = [];

	/**
	 * Finds every crossing between a and b. The curvature bound decides when a cell is settled:
	 * - Same signs: a chord is off by at most C·h²/8, so larger end values exclude a crossing.
	 * - Opposite signs: the slope differs from the mean by at most C·h/2, so a steeper cell has exactly one.
	 * Anything else is split, which finds even a day of a few seconds at the edge of the polar night.
	 */
	const search = (a: number, fa: number, b: number, fb: number) => {
		const h = b - a;
		const rising = fb >= 0;
		if (fa >= 0 === rising) {
			if (h <= MIN_CELL || Math.min(Math.abs(fa), Math.abs(fb)) > (curvature * h * h) / 8) return;
		} else {
			const slope = Math.abs(fb - fa) / h - (curvature * h) / 2;
			if (h <= MIN_CELL || slope > 0) {
				const jd = refine(height, a, fa, b, fb, Math.max(0, slope));
				if (jd >= from && jd < until) events.push({ jd, rising });
				return;
			}
		}
		const mid = a + h / 2;
		const fm = height(mid);
		search(a, fa, mid, fm);
		search(mid, fm, b, fb);
	};

	// Whole cells of a fixed grid, so an event gets the same time whatever range asks for it. SKY_FROM is on the grid.
	let a = Math.floor(first / STEP) * STEP;
	let fa = height(a);
	while (a < end && a < LAST_SAMPLE) {
		const b = Math.min(a + STEP, LAST_SAMPLE);
		const fb = height(b);
		search(a, fa, b, fb);
		a = b;
		fa = fb;
	}
	return events;
}
