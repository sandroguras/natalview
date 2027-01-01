// Rise and set with refraction traced through a layered atmosphere.
// phase8/observer.mjs scales one empirical sea-level curve by P/T. Near the horizon the bending also depends on how
// fast the air thins with height, so the scaling is weakest exactly where rise and set need it.
// Here a ray is followed upwards through dry hydrostatic air: 6.5 K/km to 11 km, then constant temperature.
// Every constant is a published physical value. None is fitted to an event time.
import { ObserverEngine } from '../phase8/observer.mjs';

const RAD = Math.PI / 180;
const EARTH = 6371008.8; // mean radius, metres
const LAPSE = 0.0065; // K/m, International Standard Atmosphere
const TROPOPAUSE = 11000; // metres
const HYDROSTATIC = 9.80665 / 287.053; // g / R for dry air, K/m
const TOP = 85000; // metres, bending above this is negligible
// n - 1 is 2.773e-4 for dry air at 15 °C and 1013.25 hPa in yellow-green light (0.57 µm).
const REFRACTIVITY = (2.773e-4 * 288.15) / 1013.25;
const STEP = 1000; // metres along the ray

const TRANSITS = 4 | 8;
const NO_REFRACTION = 512;
const TWILIGHTS = 1024 | 2048 | 4096;

const cache = new Map();

/**
 * Refraction in degrees for a ray arriving at an apparent altitude (degrees).
 * Zero pressure means the standard pressure at the observer's height, as in phase8.
 * Null when the model does not apply, including a ray that would pass below sea level.
 */
export function horizonRefraction(apparent, pressure = 0, celsius = 15, metres = 0) {
	const ground = 273.15 + celsius;
	if (![apparent, pressure, ground, metres].every(Number.isFinite)) return null;
	if (Math.abs(apparent) > 90 || pressure < 0 || metres < -500 || metres >= TROPOPAUSE) return null;
	const cold = ground - LAPSE * (TROPOPAUSE - metres);
	if (cold < 100) return null;
	const key = `${apparent}|${pressure}|${celsius}|${metres}`;
	if (cache.has(key)) return cache.get(key);

	const hPa = pressure || 1013.25 * (1 - (LAPSE * metres) / 288.15) ** (HYDROSTATIC / LAPSE);
	const atTropopause = hPa * (cold / ground) ** (HYDROSTATIC / LAPSE);
	// Relative refractive gradient, n'/n.
	const gradient = (z) => {
		const low = z < TROPOPAUSE;
		const kelvin = low ? ground - LAPSE * (z - metres) : cold;
		const p = low
			? hPa * (kelvin / ground) ** (HYDROSTATIC / LAPSE)
			: atTropopause * Math.exp((-HYDROSTATIC * (z - TROPOPAUSE)) / cold);
		const excess = (REFRACTIVITY * p) / kelvin;
		return (excess * ((low ? LAPSE : 0) - HYDROSTATIC)) / kelvin / (1 + excess);
	};
	// Height, angle above the local horizontal and accumulated bending, per metre of path.
	const slope = (z, angle) => {
		const bend = -Math.cos(angle) * gradient(z);
		return [Math.sin(angle), Math.cos(angle) / (EARTH + z) - bend, bend];
	};
	const floor = Math.min(0, metres) - 0.01;
	let z = metres,
		angle = apparent * RAD,
		total = 0,
		result = null;
	for (let k = 0; k < 4000; k++) {
		const a = slope(z, angle),
			b = slope(z + (a[0] * STEP) / 2, angle + (a[1] * STEP) / 2),
			c = slope(z + (b[0] * STEP) / 2, angle + (b[1] * STEP) / 2),
			d = slope(z + c[0] * STEP, angle + c[1] * STEP);
		const add = (i) => ((a[i] + 2 * b[i] + 2 * c[i] + d[i]) * STEP) / 6;
		z += add(0);
		angle += add(1);
		total += add(2);
		if (!(z >= floor)) break;
		if (z >= TOP) {
			result = total / RAD;
			break;
		}
	}
	if (cache.size >= 256) cache.clear();
	cache.set(key, result);
	return result;
}

/**
 * Body of a rise_trans_true_hor override. `sw` must extend phase8's ObserverEngine.
 * Only refracted rises and sets change. Transits, twilight and geometric events keep the phase8 result.
 */
export function rise(sw, ...args) {
	const [jd, id, star, ephemeris, event, geo, pressure, celsius, horizon = 0] = args;
	// Call the base method directly, so an override that calls rise() cannot recurse.
	const base = (flags, height) =>
		ObserverEngine.prototype.rise_trans_true_hor.call(
			sw,
			jd,
			id,
			star,
			ephemeris,
			flags,
			geo,
			pressure,
			celsius,
			height
		);
	const refracted = !(event & (TRANSITS | NO_REFRACTION)) && !(id === 0 && event & TWILIGHTS);
	const bend = refracted ? horizonRefraction(horizon, pressure, celsius, geo?.[2] ?? 0) : null;
	return bend === null ? base(event, horizon) : base(event | NO_REFRACTION, horizon - bend);
}
