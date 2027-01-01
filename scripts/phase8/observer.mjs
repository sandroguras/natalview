// Swiss-free observer methods for mockups/time-explorer, with the inputs and output shapes of its current engine.
// Built from spherical astronomy, Astronomy Engine and published photometry. Julian days are UT, angles are degrees,
// geo is [longitude east, latitude north, metres]. A subclass supplies calc_ut(jd, id, flags).
// ΔT is Astronomy Engine's: call its SetDeltaTFunction to share the clock used by calc_ut.
import { createObserver } from 'sizuste-ephemeris/observer';
import {
	AngleBetween,
	AngleFromSun,
	Body,
	Equator,
	GeoVector,
	HelioVector,
	Illumination,
	InverseRefraction,
	KM_PER_AU,
	MakeTime,
	Observer,
	Refraction,
	RotationAxis,
	SiderealTime,
	Vector,
	e_tilt
} from 'astronomy-engine';

const RAD = Math.PI / 180;
const J2000 = 2451545;
const BODIES = [
	Body.Sun,
	Body.Moon,
	Body.Mercury,
	Body.Venus,
	Body.Mars,
	Body.Jupiter,
	Body.Saturn,
	Body.Uranus,
	Body.Neptune,
	Body.Pluto
];
// Mean radii in kilometres, in the same order.
const RADII = [696000, 1737.4, 2439.4, 6051.8, 3389.5, 69911, 58232, 25362, 24622, 1188.3];
// Mean distances in AU, used only when a fixed disc size is requested.
const SUN_DISTANCE = 1;
const MOON_DISTANCE = 384400 / KM_PER_AU;

const SET = 2;
const UPPER_TRANSIT = 4;
const LOWER_TRANSIT = 8;
const GEOCENTRIC_NO_LATITUDE = 128;
const DISC_CENTRE = 256;
const NO_REFRACTION = 512;
const TWILIGHT = [
	[1024, -6],
	[2048, -12],
	[4096, -18]
];
const DISC_BOTTOM = 8192;
const FIXED_DISC = 16384;

const SAMPLE = 1 / 24;
const WINDOW = 28; // hours

const norm = (x) => ((x % 360) + 360) % 360;
const wrap = (x) => norm(x + 180) - 180;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

function timeAt(jd) {
	if (!Number.isFinite(jd)) throw new TypeError('Julian day must be finite');
	return MakeTime(jd - J2000);
}

const siderealDeg = (time) => SiderealTime(time) * 15;

// Ecliptic and equatorial directions share the x axis. A positive angle turns ecliptic into equatorial.
function tilt(lon, lat, angle) {
	const x = Math.cos(lat * RAD) * Math.cos(lon * RAD),
		y = Math.cos(lat * RAD) * Math.sin(lon * RAD),
		z = Math.sin(lat * RAD);
	const c = Math.cos(angle * RAD),
		s = Math.sin(angle * RAD);
	const v = y * c - z * s,
		w = y * s + z * c;
	return [norm(Math.atan2(v, x) / RAD), Math.atan2(w, Math.hypot(x, v)) / RAD];
}

// Hour angle and declination to azimuth (from south through west) and altitude.
function horizontal(hourAngle, dec, lat) {
	const x = Math.cos(dec * RAD) * Math.cos(hourAngle * RAD),
		west = Math.cos(dec * RAD) * Math.sin(hourAngle * RAD),
		z = Math.sin(dec * RAD);
	const south = x * Math.sin(lat * RAD) - z * Math.cos(lat * RAD),
		up = x * Math.cos(lat * RAD) + z * Math.sin(lat * RAD);
	return { azimuth: norm(Math.atan2(west, south) / RAD), altitude: Math.atan2(up, Math.hypot(south, west)) / RAD };
}

// Scale of standard refraction (1010 hPa, 10 °C). Zero pressure means a standard atmosphere at the observer's height.
function air(pressure, celsius, metres) {
	const hPa = pressure || 1013.25 * Math.max(0, 1 - (0.0065 * metres) / 288.15) ** 5.255;
	return (hPa / 1010) * (283 / (273 + celsius));
}

function validPlace(geo) {
	return geo?.length >= 2 && Number.isFinite(geo[0]) && Math.abs(geo[1]) <= 90 && Number.isFinite(geo[2] ?? 0);
}

// Mallama and Hilton (2018), Computing apparent planetary magnitudes for The Astronomical Almanac.
// r and d are the distances from the Sun and Earth in AU, a is the phase angle in degrees.
function magnitude(id, jd, r, d, a, tilts) {
	const poly = (...c) => c.reduceRight((sum, k) => sum * a + k, 0);
	const base = 5 * Math.log10(r * d);
	switch (id) {
		case 2:
			return base + poly(-0.613, 6.328e-2, -1.6336e-3, 3.3644e-5, -3.4265e-7, 1.6893e-9, -3.0334e-12);
		case 3:
			return (
				base +
				(a <= 163.7
					? poly(-4.384, -1.044e-3, 3.687e-4, -2.814e-6, 8.938e-9)
					: poly(236.05828, -2.81914, 8.39034e-3))
			);
		case 4:
			return base + (a <= 50 ? poly(-1.601, 2.267e-2, -1.302e-4) : poly(-0.367, -2.573e-2, 3.445e-4));
		case 5:
			return base + poly(-9.395, -3.7e-4, 6.16e-4);
		case 6: {
			// The rings are dark when the Sun and Earth are on opposite sides of their plane.
			const [earth, sun] = tilts;
			const s = earth * sun > 0 ? Math.sqrt(Math.sin(Math.abs(earth) * RAD) * Math.sin(Math.abs(sun) * RAD)) : 0;
			return base - 8.914 - 1.825 * s + 0.026 * a - 0.378 * s * Math.exp(-2.25 * a);
		}
		case 7:
			return base + poly(-7.11, 6.587e-3, 1.045e-4) - (8.4e-4 * (Math.abs(tilts[0]) + Math.abs(tilts[1]))) / 2;
		case 8: {
			const year = 2000 + (jd - J2000) / 365.25;
			return base + (year >= 2000 ? -7 : -6.89 - 0.0054 * Math.max(0, year - 1980));
		}
		default:
			return base - 1 + 0.04 * a;
	}
}

// Latitudes of the Earth and the Sun above the planet's equator, which is also Saturn's ring plane.
function axisTilts(body, time, fromEarth, fromSun) {
	const { north } = RotationAxis(body, time);
	return [fromEarth, fromSun].map((v) => {
		const dot = v.x * north.x + v.y * north.y + v.z * north.z;
		return Math.asin(clamp(-dot / (v.Length() * north.Length()), -1, 1)) / RAD;
	});
}

export class ObserverEngine {
	calc_ut() {
		throw new Error('ObserverEngine needs a calc_ut(jd, id, flags) implementation');
	}

	/** Greenwich apparent sidereal time, hours. */
	sidtime(jd) {
		return SiderealTime(timeAt(jd));
	}

	/** Ecliptic (flag 0) or equatorial (flag 1) direction of date to the horizon. No parallax is applied. */
	azalt(jd, flag, geo, pressure, celsius, xin) {
		const time = timeAt(jd);
		const [ra, dec] = flag === 1 ? xin : tilt(xin[0], xin[1], e_tilt(time).tobl);
		const { azimuth, altitude } = horizontal(siderealDeg(time) + geo[0] - ra, dec, geo[1]);
		// Refraction counts only when it lifts the point to the horizon or above it.
		const lifted = altitude + air(pressure, celsius, geo[2] ?? 0) * Refraction('normal', altitude);
		return { azimuth, trueAltitude: altitude, apparentAltitude: lifted >= 0 ? Math.min(90, lifted) : altitude };
	}

	/** Azimuth from south and true altitude to ecliptic (flag 0, in the ra and dec fields) or equatorial (flag 1). */
	azalt_rev(jd, flag, geo, xin) {
		const time = timeAt(jd);
		const [azimuth, altitude] = xin,
			lat = geo[1];
		const south = Math.cos(altitude * RAD) * Math.cos(azimuth * RAD),
			west = Math.cos(altitude * RAD) * Math.sin(azimuth * RAD),
			up = Math.sin(altitude * RAD);
		const x = south * Math.sin(lat * RAD) + up * Math.cos(lat * RAD),
			z = up * Math.sin(lat * RAD) - south * Math.cos(lat * RAD);
		const ra = norm(siderealDeg(time) + geo[0] - Math.atan2(west, x) / RAD),
			dec = Math.atan2(z, Math.hypot(x, west)) / RAD;
		if (flag === 1) return { ra, dec, distance: 1 };
		const [lon, latitude] = tilt(ra, dec, -e_tilt(time).tobl);
		return { ra: lon, dec: latitude, distance: 1 };
	}

	/** Next rise (1), set (2), upper (4) or lower (8) transit: the time is element 0. Null when there is none. */
	rise_trans(jd, id, star, ephemeris, event, geo, pressure, celsius) {
		return this.rise_trans_true_hor(jd, id, star, ephemeris, event, geo, pressure, celsius, 0);
	}

	/** As rise_trans, with the height of the horizon in degrees. */
	rise_trans_true_hor(jd, id, star, ephemeris, event, geo, pressure, celsius, horizon) {
		if (star) throw new RangeError('Star events are not supported');
		if (!Number.isFinite(jd) || !Number.isFinite(horizon) || !validPlace(geo)) return null;
		const at =
			event & (UPPER_TRANSIT | LOWER_TRANSIT)
				? this.#transit(jd, id, event, geo, ephemeris)
				: this.#crossing(jd, id, event, geo, ephemeris, pressure, celsius, horizon);
		if (at === null) return null;
		const result = new Float64Array(10);
		result[0] = at;
		return result;
	}

	// Hour angle, declination and distance (AU). The Sun, Moon and planets include the observer's parallax.
	#local(jd, id, event, geo, ephemeris) {
		const time = timeAt(jd),
			meridian = siderealDeg(time) + geo[0];
		if (id >= 0 && id < BODIES.length && !(event & GEOCENTRIC_NO_LATITUDE)) {
			const height = geo[2] ?? 0;
			if (height >= -500 && height <= 10000) {
				// Project the same apparent state used by Explorer. calc_ut already owns the UT to TT conversion.
				const observer = createObserver(
					() => ({ sidereal: meridian, tt: time.tt + J2000 }),
					() => {
						const [ra, dec, distance] = this.calc_ut(jd, id, 2050);
						return { ra, dec, distance };
					}
				);
				return observer.horizontalPosition(jd, id, { lon: wrap(geo[0]), lat: geo[1], height });
			}
			// Explorer also accepts elevations outside the library's WGS84 site bounds.
			const q = Equator(BODIES[id], time, new Observer(geo[1], geo[0], geo[2] ?? 0), true, true);
			return { hourAngle: meridian - q.ra * 15, dec: q.dec, distance: q.dist };
		}
		const [lon, lat, distance] = this.calc_ut(jd, id, ephemeris);
		const [ra, dec] = tilt(lon, event & GEOCENTRIC_NO_LATITUDE ? 0 : lat, e_tilt(time).tobl);
		return { hourAngle: meridian - ra, dec, distance };
	}

	#transit(jd, id, event, geo, ephemeris) {
		const target = event & UPPER_TRANSIT ? 0 : 180;
		const ahead = (t) => target - this.#local(t, id, event, geo, ephemeris).hourAngle;
		const rate = id === 1 ? 347.8 : id === 0 ? 360 : 360.9856;
		const first = norm(ahead(jd)) / rate;
		for (const turn of [0, 1]) {
			let t = jd + first + (turn * 360) / rate;
			for (let k = 0; k < 12; k++) {
				const step = wrap(ahead(t)) / rate;
				t += step;
				if (Math.abs(step) < 1e-9) break;
			}
			if (t > jd) return t;
		}
		return null;
	}

	#crossing(jd, id, event, geo, ephemeris, pressure, celsius, horizon) {
		let flags = event,
			height = horizon;
		const twilight = id === 0 && TWILIGHT.find(([bit]) => event & bit);
		if (twilight) {
			flags |= DISC_CENTRE | NO_REFRACTION;
			height = twilight[1];
		}
		// True altitude of a point seen on the horizon. InverseRefraction is negative.
		const edge =
			height +
			(flags & NO_REFRACTION ? 0 : air(pressure, celsius, geo[2] ?? 0) * InverseRefraction('normal', height));
		const radius = flags & DISC_CENTRE ? 0 : (RADII[id] ?? 0);
		const limb = flags & DISC_BOTTOM ? -1 : 1;
		const fixed = flags & FIXED_DISC ? [SUN_DISTANCE, MOON_DISTANCE][id] : undefined;
		const side = flags & SET ? -1 : 1;
		// Positive once the wanted event has happened.
		const progress = (t) => {
			const q = this.#local(t, id, flags, geo, ephemeris);
			const disc = radius ? Math.asin(Math.min(1, radius / KM_PER_AU / (fixed ?? q.distance))) / RAD : 0;
			return side * (horizontal(q.hourAngle, q.dec, geo[1]).altitude + limb * disc - edge);
		};
		const root = (from, to) => {
			let lo = from,
				hi = to;
			for (let k = 0; k < 26; k++) {
				const mid = (lo + hi) / 2;
				if (progress(mid) < 0) lo = mid;
				else hi = mid;
			}
			return hi;
		};
		// A short appearance or disappearance can fall between two samples. Look for an opposite sign in the interval.
		const hidden = (from, to, sign) => {
			const ratio = (Math.sqrt(5) - 1) / 2;
			let lo = from,
				hi = to,
				u = hi - ratio * (hi - lo),
				v = lo + ratio * (hi - lo),
				a = sign * progress(u),
				b = sign * progress(v);
			for (let k = 0; k < 24; k++) {
				if (a < 0) return u;
				if (b < 0) return v;
				if (a < b) {
					hi = v;
					v = u;
					b = a;
					u = hi - ratio * (hi - lo);
					a = sign * progress(u);
				} else {
					lo = u;
					u = v;
					a = b;
					v = lo + ratio * (hi - lo);
					b = sign * progress(v);
				}
			}
			return null;
		};
		let left = jd,
			before = progress(left);
		if (!Number.isFinite(before)) return null;
		for (let k = 1; k <= WINDOW; k++) {
			const right = jd + k * SAMPLE,
				after = progress(right);
			if (before < 0 && after >= 0) return root(left, right);
			// Within an hour of a turning point the altitude changes by about half a degree at most.
			if (before < 0 === after < 0 && Math.min(Math.abs(before), Math.abs(after)) < 1) {
				const turn = hidden(left, right, before < 0 ? -1 : 1);
				if (turn !== null) return before < 0 ? root(left, turn) : root(turn, right);
			}
			left = right;
			before = after;
		}
		return null;
	}

	/**
	 * Continuous sector from 1 (rising) through 10 (upper meridian), 19 (setting) and 28 (lower meridian) to 37.
	 * Each quarter divides the body's own semi-arc. Method 0 uses its ecliptic latitude, method 1 sets it to zero.
	 */
	gauquelin_sector(jd, id, star, flags, method, geo) {
		if (star) throw new RangeError('Star sectors are not supported');
		if (method !== 0 && method !== 1) throw new RangeError('Only geometric sector methods 0 and 1 are supported');
		if (!Number.isFinite(jd) || !validPlace(geo)) return null;
		const time = timeAt(jd);
		const [lon, lat] = this.calc_ut(jd, id, flags);
		const [ra, dec] = tilt(lon, method === 1 ? 0 : lat, e_tilt(time).tobl);
		const shift = Math.tan(dec * RAD) * Math.tan(geo[1] * RAD);
		// A body that never rises or never sets has no semi-arcs to divide.
		if (!(Math.abs(shift) < 1)) return null;
		const day = 90 + Math.asin(shift) / RAD,
			hourAngle = wrap(siderealDeg(time) + geo[0] - ra);
		const sector =
			Math.abs(hourAngle) <= day ? 9 + (9 * hourAngle) / day : 27 + (9 * wrap(hourAngle - 180)) / (180 - day);
		return 1 + (sector >= 36 ? sector - 36 : sector);
	}

	/** Lit fraction, diameter in arcseconds, visual magnitude and elongation in degrees. Null for other bodies. */
	light(jd, i) {
		const body = BODIES[i];
		if (!body || !Number.isFinite(jd)) return null;
		const time = timeAt(jd);
		// Light-time is included. Aberration changes neither distances nor the phase.
		const seen = GeoVector(body, time, false),
			distance = seen.Length();
		const diameter = (2 * Math.asin(RADII[i] / KM_PER_AU / distance) * 3600) / RAD;
		if (i === 0) return { lit: 1, elongation: 0, diameter, mag: Illumination(body, time).mag };
		const earth = HelioVector(Body.Earth, time);
		const fromSun = new Vector(earth.x + seen.x, earth.y + seen.y, earth.z + seen.z, time);
		const phase = AngleBetween(seen, fromSun);
		const mag =
			i === 1
				? Illumination(body, time).mag
				: magnitude(
						i,
						jd,
						fromSun.Length(),
						distance,
						phase,
						i === 6 || i === 7 ? axisTilts(body, time, seen, fromSun) : undefined
					);
		return { lit: (1 + Math.cos(phase * RAD)) / 2, elongation: AngleFromSun(body, time), diameter, mag };
	}
}
