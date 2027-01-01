// Swiss-free counterparts of the non-natal methods in src/lib/astro/ephemeris.ts, with the same inputs and outputs.
// Julian days are UT. TT follows Astronomy Engine's ΔT: call its SetDeltaTFunction to share the app's clock.
import {
	SphereFromVector,
	VectorFromSphere,
	Rotation_ECT_EQD,
	Body,
	EquatorFromVector,
	GeoVector,
	HelioState,
	Illumination,
	MakeTime,
	RotateState,
	RotateVector,
	Rotation_EQJ_ECT,
	Rotation_EQJ_EQD,
	SiderealTime
} from 'astronomy-engine';

const PLANETS = {
	mercury: Body.Mercury,
	venus: Body.Venus,
	mars: Body.Mars,
	jupiter: Body.Jupiter,
	saturn: Body.Saturn,
	uranus: Body.Uranus,
	neptune: Body.Neptune,
	pluto: Body.Pluto
};
const GEOCENTRIC = { sun: Body.Sun, moon: Body.Moon, ...PLANETS };
const HELIOCENTRIC = { earth: Body.Earth, ...PLANETS };

const norm = (x) => ((x % 360) + 360) % 360;

function timeAt(jdUT) {
	if (!Number.isFinite(jdUT)) throw new TypeError('Julian day must be finite');
	return MakeTime(jdUT - 2451545);
}

function pick(bodies, name) {
	if (!Object.hasOwn(bodies, name)) throw new RangeError(`Unsupported body: ${name}`);
	return bodies[name];
}

/** Apparent geocentric right ascension and declination, degrees, true equator and equinox of date. */
export function equatorialPosition(jdUT, body, longitude) {
	const target = pick(GEOCENTRIC, body);
	const time = timeAt(jdUT);
	// Light-time and aberration for the Sun and planets. GeoVector returns the Moon without a separate correction.
	const geo = GeoVector(target, time, true);
	let vector;
	if (longitude === undefined) vector = RotateVector(Rotation_EQJ_EQD(time), geo);
	else {
		const sphere = SphereFromVector(RotateVector(Rotation_EQJ_ECT(time), geo));
		sphere.lon = longitude;
		vector = RotateVector(Rotation_ECT_EQD(time), VectorFromSphere(sphere, time));
	}
	const { ra, dec } = EquatorFromVector(vector);
	return { ra: norm(ra * 15), dec };
}

/** Geometric heliocentric position (AU) and velocity (AU/day), true ecliptic and equinox of date. */
export function heliocentricState(jdUT, body) {
	const target = pick(HELIOCENTRIC, body);
	const time = timeAt(jdUT);
	const fixed = HelioState(target, time);
	const state = RotateState(Rotation_EQJ_ECT(time), fixed);
	// RotateState turns the velocity but leaves out the motion of the of-date axes themselves (precession and nutation).
	// A central difference over one day adds it.
	const before = RotateVector(Rotation_EQJ_ECT(time.AddDays(-0.5)), fixed);
	const after = RotateVector(Rotation_EQJ_ECT(time.AddDays(0.5)), fixed);
	return {
		position: [state.x, state.y, state.z],
		velocity: [state.vx + after.x - before.x, state.vy + after.y - before.y, state.vz + after.z - before.z]
	};
}

/** Illuminated fraction of the Moon's disc seen from the Earth's centre, 0 to 1. */
export function lunarIllumination(jdUT) {
	return Illumination(Body.Moon, timeAt(jdUT)).phase_fraction;
}

/** Greenwich apparent sidereal time, degrees. */
export function siderealTimeDeg(jdUT) {
	return norm(SiderealTime(timeAt(jdUT)) * 15);
}
