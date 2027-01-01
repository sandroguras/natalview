// Eclipse geometry from Astronomy Engine positions. Times are UT Julian days,
// vectors are kilometres in the true equator of date, longitudes are east-positive.
// This module has a package import, so it must be bundled rather than inlined.
import {
	AstroTime,
	Body,
	DeltaT_EspenakMeeus,
	GeoMoon,
	HelioState,
	HelioVector,
	MassProduct,
	RotateState,
	RotateVector,
	Rotation_EQJ_ECL,
	Rotation_EQJ_EQD,
	SiderealTime
} from 'astronomy-engine';

const EPOCH = 2451545,
	AU = 149597870.7,
	LIGHT = 173.1446326846693, // AU per day
	RAD = Math.PI / 180,
	MONTH = 29.530588861,
	NEW_MOON = 2451550.09766,
	EARTH = 6378.137,
	POLE = EARTH * (1 - 1 / 298.257223563),
	// The conventional eclipse semidiameter of 959.63 arcseconds at one AU.
	SUN = 695990,
	// Lunar radii for the penumbra (mean limb) and the core shadow (limb valleys).
	LIMB = 0.2725076 * EARTH,
	CORE = 0.272281 * EARTH,
	MOON = 1737.4,
	// Danjon's allowance for the atmosphere in the Earth's shadow.
	SHADOW = 1.01 * EARTH;

// Bit values shared by the Explorer's eclipse consumers.
const CENTRAL = 1,
	NONCENTRAL = 2,
	TOTAL = 4,
	ANNULAR = 8,
	PARTIAL = 16,
	HYBRID = 32,
	PENUMBRAL = 64,
	VISIBLE = 128,
	MAX_VISIBLE = 256;

const PLANETS = [
	Body.Mercury,
	Body.Venus,
	Body.EMB,
	Body.Mars,
	Body.Jupiter,
	Body.Saturn,
	Body.Uranus,
	Body.Neptune,
	Body.Pluto
];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const size = (a) => Math.hypot(a[0], a[1], a[2]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// a + b * k
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a) => {
	const n = size(a);
	return [a[0] / n, a[1] / n, a[2] / n];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const separation = (a, b) => Math.atan2(size(cross(a, b)), dot(a, b));
const wrap360 = (x) => ((x % 360) + 360) % 360;
const wrap180 = (x) => wrap360(x + 180) - 180;
const modulo = (a, n) => ((a % n) + n) % n;

// Bracketed false position with the Illinois correction.
function root(f, a, b) {
	let fa = f(a),
		fb = f(b),
		side = 0,
		last = Infinity;
	if (fa === 0) return a;
	if (fb === 0) return b;
	if (!(fa < 0 !== fb < 0)) return 0;
	for (let i = 0; i < 80; i++) {
		const c = b - (fb * (b - a)) / (fb - fa);
		if (Math.abs(c - last) < 1e-9) return c;
		last = c;
		const fc = f(c);
		if (fc === 0) return c;
		if (fc < 0 === fb < 0) {
			b = c;
			fb = fc;
			if (side === -1) fa /= 2;
			side = -1;
		} else {
			a = c;
			fa = fc;
			if (side === 1) fb /= 2;
			side = 1;
		}
	}
	return last;
}

// Centre of the near-parabolic minimum of f between two times.
function minimum(f, a, b) {
	const step = 30 / 86400;
	return root((t) => f(t + step) - f(t - step), a, b);
}

// The point of the Earth's ellipsoid whose outward unit normal is n.
function support(n) {
	const x = EARTH * EARTH * n[0],
		y = EARTH * EARTH * n[1],
		z = POLE * POLE * n[2],
		s = Math.sqrt(x * n[0] + y * n[1] + z * n[2]);
	return [x / s, y / s, z / s];
}

// Shadow radii in km at a distance h behind the Moon. A positive core radius
// is the umbra, a negative one the antumbra.
function cone(h, distance) {
	const outer = Math.asin((SUN + LIMB) / distance),
		inner = Math.asin((SUN - CORE) / distance);
	return {
		penumbra: LIMB / Math.cos(outer) + h * Math.tan(outer),
		core: CORE / Math.cos(inner) - h * Math.tan(inner)
	};
}

// The Moon's shadow axis against the Earth's outline seen along that axis.
// gap is the signed distance from the outline, negative when the axis hits Earth.
function moonShadow({ sun, moon }) {
	const line = sub(moon, sun),
		distance = size(line),
		axis = unit(line),
		closest = add(moon, axis, -dot(moon, axis)),
		r = size(closest);
	let n = r > 1e-6 ? unit(closest) : unit(cross(axis, [0, 0, 1]));
	if (r > 500)
		for (let i = 0; i < 5; i++) {
			const side = cross(axis, n);
			n = unit(add(n, side, dot(sub(closest, support(n)), side) / dot(closest, n)));
		}
	const edge = support(n);
	return {
		axis,
		distance,
		r,
		normal: n,
		gap: dot(sub(closest, edge), n),
		...cone(dot(sub(edge, moon), axis), distance)
	};
}

// Where the axis first meets the ellipsoid, solved with the poles stretched to a sphere.
function landing({ moon }, { axis, distance }) {
	const k = EARTH / POLE,
		m = [moon[0], moon[1], moon[2] * k],
		v = [axis[0], axis[1], axis[2] * k];
	const a = dot(v, v),
		b = dot(m, v),
		disc = b * b - a * (dot(m, m) - EARTH * EARTH);
	if (disc < 0) return null;
	const h = (-b - Math.sqrt(disc)) / a,
		p = add(moon, axis, h);
	return {
		normal: unit([p[0] / EARTH ** 2, p[1] / EARTH ** 2, p[2] / POLE ** 2]),
		core: cone(h, distance).core
	};
}

// The Moon against the Earth's shadow, measured across the shadow axis.
function earthShadow({ sun, moon }) {
	const distance = size(sun),
		axis = unit([-sun[0], -sun[1], -sun[2]]),
		h = dot(moon, axis);
	return {
		r: size(add(moon, axis, -h)),
		umbra: SHADOW - (h * (SUN - EARTH)) / distance,
		penumbra: SHADOW + (h * (SUN + EARTH)) / distance
	};
}

// Fraction of a disc of radius a hidden by a disc of radius b at distance c.
function covered(a, b, c) {
	if (c >= a + b) return 0;
	if (c <= Math.abs(a - b)) return b >= a ? 1 : (b / a) ** 2;
	const x = (c * c + a * a - b * b) / (2 * c),
		y = Math.sqrt(Math.max(0, a * a - x * x));
	return (a * a * Math.atan2(y, x) + b * b * Math.atan2(y, c - x) - c * y) / (Math.PI * a * a);
}

// Mean refraction at sea level for a true altitude in degrees.
function apparent(alt) {
	return alt < -1 ? alt : alt + 1.02 / 60 / Math.tan((alt + 10.3 / (alt + 5.11)) * RAD);
}

const IERS = [
	[2005, 64.69],
	[2010, 66.07],
	[2015, 67.64],
	[2020, 69.36],
	[2022, 69.29],
	[2024, 69.18],
	[2026, 69.1]
];
const excess = DeltaT_EspenakMeeus(26 * 365.24217 + 14) - 69.1;

export class EclipseEngine {
	#events = new Map();
	#series = new Map();

	// TT minus UT in seconds. A subclass with its own clock should override this.
	// Recent values replace the 2005 prediction, whose excess then fades out by 2150.
	deltaTSeconds(jd) {
		const ut = jd - EPOCH,
			year = 2000 + (ut - 14) / 365.24217;
		if (year < 2005 || year >= 2150) return DeltaT_EspenakMeeus(ut);
		if (year >= 2026) return DeltaT_EspenakMeeus(ut) - (excess * (2150 - year)) / 124;
		const i = IERS.findIndex(([y]) => y > year),
			[a, from] = IERS[i - 1],
			[b, to] = IERS[i];
		return from + ((to - from) * (year - a)) / (b - a);
	}

	#time(jd) {
		const time = new AstroTime(jd - EPOCH);
		time.tt = time.ut + this.deltaTSeconds(jd) / 86400;
		return time;
	}

	// Apparent geocentric Sun and Moon. A subclass may supply a finer ephemeris here.
	eclipseVectors(jd) {
		const time = this.#time(jd),
			turn = Rotation_EQJ_EQD(time);
		const km = (v, sign) => {
			const q = RotateVector(turn, v);
			return [q.x * sign * AU, q.y * sign * AU, q.z * sign * AU];
		};
		// Backdating the Earth covers the Sun's light time and annual aberration.
		let earth = HelioVector(Body.Earth, this.#time(jd - 1 / LIGHT));
		earth = HelioVector(Body.Earth, this.#time(jd - earth.Length() / LIGHT));
		return { sun: km(earth, -1), moon: km(GeoMoon(time), 1) };
	}

	// Barycentric J2000 ecliptic Sun in AU and AU per day, geometric.
	solarState(jd) {
		const time = this.#time(jd),
			sum = [0, 0, 0, 0, 0, 0];
		let mass = MassProduct(Body.Sun);
		for (const body of PLANETS) {
			const gm = MassProduct(body),
				s = HelioState(body, time);
			mass += gm;
			[s.x, s.y, s.z, s.vx, s.vy, s.vz].forEach((v, i) => (sum[i] -= gm * v));
		}
		const [x, y, z, vx, vy, vz] = sum.map((v) => v / mass);
		const q = RotateState(Rotation_EQJ_ECL(), { x, y, z, vx, vy, vz, t: time });
		return [q.x, q.y, q.z, q.vx, q.vy, q.vz];
	}

	#sidereal(jd) {
		return SiderealTime(this.#time(jd)) * 15;
	}

	#geographic(normal, jd) {
		return [
			wrap180(Math.atan2(normal[1], normal[0]) / RAD - this.#sidereal(jd)),
			Math.asin(Math.max(-1, Math.min(1, normal[2]))) / RAD
		];
	}

	#peak(k, lunar) {
		const n = lunar ? k + 0.5 : k,
			mean = NEW_MOON + MONTH * n + 0.00015437 * (n / 1236.85) ** 2;
		const indexed = this.indexedPeak?.(mean, lunar);
		if (indexed !== undefined) return indexed;
		const shadow = lunar ? earthShadow : moonShadow;
		return minimum((t) => shadow(this.eclipseVectors(t)).r ** 2, mean - 1, mean + 1);
	}

	#occurs(k, lunar) {
		const v = this.eclipseVectors(this.#peak(k, lunar));
		if (lunar) {
			const q = earthShadow(v);
			return q.r < q.penumbra + MOON;
		}
		const q = moonShadow(v);
		return q.gap < q.penumbra;
	}

	// Saros number and place in the series. One Saros is 223 lunations, and the
	// number advances by 38 (modulo 223) with each lunation.
	#saros(k, lunar) {
		const number = modulo(38 * k + (lunar ? 124 : 112) - 1, 223) + 1,
			key = (lunar ? 'L' : 'S') + number;
		let first = this.#series.get(key);
		if (first === undefined || k < first || k >= first + 90 * 223) {
			let inside = 0,
				outside = 90;
			while (outside - inside > 1) {
				const mid = (inside + outside) >> 1;
				if (this.#occurs(k - 223 * mid, lunar)) inside = mid;
				else outside = mid;
			}
			first = k - 223 * inside;
			this.#series.set(key, first);
		}
		return [number, (k - first) / 223 + 1];
	}

	#lunation(jd, lunar) {
		return Math.round((jd - NEW_MOON) / MONTH - (lunar ? 0.5 : 0));
	}

	// The eclipse of lunation k, or null. Lunation 0 begins with the new Moon of 6 January 2000.
	#event(k, lunar) {
		const key = (lunar ? 'L' : 'S') + k;
		let event = this.#events.get(key);
		if (event === undefined) {
			const n = lunar ? k + 0.5 : k,
				latitude = (160.7108 + 390.67050284 * n - 0.0016118 * (n / 1236.85) ** 2) * RAD;
			// Too far from a node for any eclipse.
			if (Math.abs(Math.sin(latitude)) > 0.42) event = null;
			else event = lunar ? this.#lunarEvent(k) : this.#solarEvent(k);
			if (this.#events.size > 4000) this.#events.clear();
			this.#events.set(key, event);
		}
		return event;
	}

	#solarEvent(k) {
		const at = (t) => moonShadow(this.eclipseVectors(t));
		const peak = this.#peak(k, false),
			vectors = this.eclipseVectors(peak),
			top = moonShadow(vectors);
		if (top.gap >= top.penumbra) return null;
		const tret = Array(10).fill(0);
		tret[0] = peak;
		const contacts = (i, f) => {
			const edge = (t) => f(at(t));
			tret[i] = root(edge, peak - 0.3, peak);
			tret[i + 1] = root(edge, peak, peak + 0.3);
		};
		contacts(2, (q) => q.gap - q.penumbra);
		const central = top.gap < 0;
		let retFlag = PARTIAL;
		if (central || top.gap < Math.abs(top.core)) {
			contacts(4, (q) => q.gap - Math.abs(q.core));
			retFlag = (top.core > 0 ? TOTAL : ANNULAR) | NONCENTRAL;
		}
		if (central) {
			contacts(6, (q) => q.gap);
			// The core can change sign between the ends of the path and its middle.
			const cores = [at(tret[6]).core, landing(vectors, top)?.core ?? top.core, at(tret[7]).core];
			const total = cores.some((c) => c > 0),
				annular = cores.some((c) => c <= 0);
			retFlag = (total && annular ? HYBRID : total ? TOTAL : ANNULAR) | CENTRAL;
		}
		return { retFlag, tret };
	}

	#lunarEvent(k) {
		const at = (t) => earthShadow(this.eclipseVectors(t));
		const peak = this.#peak(k, true),
			top = at(peak);
		if (top.r >= top.penumbra + MOON) return null;
		const tret = Array(10).fill(0);
		tret[0] = peak;
		const contacts = (i, f) => {
			const edge = (t) => f(at(t));
			tret[i] = root(edge, peak - 0.25, peak);
			tret[i + 1] = root(edge, peak, peak + 0.25);
		};
		contacts(6, (q) => q.r - q.penumbra - MOON);
		let retFlag = PENUMBRAL;
		if (top.r < top.umbra + MOON) {
			retFlag = PARTIAL;
			contacts(2, (q) => q.r - q.umbra - MOON);
		}
		if (top.r < top.umbra - MOON) {
			retFlag = TOTAL;
			contacts(4, (q) => q.r - q.umbra + MOON);
		}
		return { retFlag, tret };
	}

	// Eclipses strictly after (or before) jd, within about a century.
	*#sequence(jd, backwards, lunar) {
		if (!Number.isFinite(jd)) return;
		const step = backwards ? -1 : 1,
			start = this.#lunation(jd, lunar) - step;
		for (let i = 0; i < 1300; i++) {
			const event = this.#event(start + i * step, lunar);
			if (event && (event.tret[0] - jd) * step > 0) yield event;
		}
	}

	#search(jd, kind, backwards, lunar) {
		const types = kind & (TOTAL | ANNULAR | PARTIAL | HYBRID | PENUMBRAL),
			lines = kind & (CENTRAL | NONCENTRAL);
		for (const { retFlag, tret } of this.#sequence(jd, backwards, lunar)) {
			if (types && !(retFlag & types)) continue;
			if (lines && !lunar && !(retFlag & lines) && !(retFlag & types & PARTIAL)) continue;
			return { retFlag, tret: [...tret] };
		}
		return null;
	}

	// tret: maximum, unused, partial start/end, core start/end, centre line start/end.
	sol_eclipse_when_glob(jd, flags, kind = 0, backwards = false) {
		return this.#search(jd, kind, backwards, false);
	}

	// tret: maximum, unused, partial start/end, total start/end, penumbral start/end.
	lun_eclipse_when(jd, flags, kind = 0, backwards = false) {
		return this.#search(jd, kind, backwards, true);
	}

	// Topocentric Sun and Moon for an observer given as [longitude, latitude, metres].
	#observe(jd, [lon, lat, height = 0]) {
		const { sun, moon } = this.eclipseVectors(jd),
			phi = lat * RAD,
			theta = (this.#sidereal(jd) + lon) * RAD;
		const up = [Math.cos(phi) * Math.cos(theta), Math.cos(phi) * Math.sin(theta), Math.sin(phi)],
			east = [-Math.sin(theta), Math.cos(theta), 0],
			north = cross(up, east),
			place = add(support(up), up, height / 1000);
		const s = sub(sun, place),
			m = sub(moon, place);
		const horizontal = (v) => {
			const alt = Math.asin(dot(unit(v), up)) / RAD;
			// Azimuth runs from south through west.
			return [wrap360(Math.atan2(dot(v, east), dot(v, north)) / RAD + 180), alt, apparent(alt)];
		};
		const line = sub(moon, sun);
		return {
			sun: horizontal(s),
			moon: horizontal(m),
			sep: separation(s, m),
			solar: Math.asin(SUN / size(s)),
			limb: Math.asin(LIMB / size(m)),
			core: Math.asin(CORE / size(m)),
			shadow: cone(dot(sub(place, moon), unit(line)), size(line)).core
		};
	}

	// attr: magnitude, diameter ratio, obscuration, core diameter in km (negative for an
	// umbra), azimuth, true and apparent altitude, elongation, catalogue magnitude, Saros, member.
	#solarView(jd, geo, forced = 0) {
		const q = this.#observe(jd, geo),
			attr = Array(20).fill(0);
		const type =
			forced ||
			(q.sep <= q.core - q.solar
				? TOTAL
				: q.sep <= q.solar - q.core
					? ANNULAR
					: q.sep < q.solar + q.limb
						? PARTIAL
						: 0);
		const ratio = q.limb / q.solar;
		attr[0] = Math.max(0, (q.solar + q.limb - q.sep) / (2 * q.solar));
		attr[1] = ratio;
		attr[2] = type === TOTAL ? 1 : covered(q.solar, q.limb, q.sep);
		attr[3] = -2 * q.shadow;
		attr.splice(4, 3, ...q.sun);
		attr[7] = q.sep / RAD;
		attr[8] = type & (TOTAL | ANNULAR) ? ratio : attr[0];
		[attr[9], attr[10]] = type ? this.#saros(this.#lunation(jd, false), false) : [-1, -1];
		return { type, attr };
	}

	// The centre line, or the closest point of the Earth when the axis misses it.
	sol_eclipse_where(jd, _flags) {
		const vectors = this.eclipseVectors(jd),
			q = moonShadow(vectors),
			hit = q.gap < 0 ? landing(vectors, q) : null;
		const geopos = Array(10).fill(0);
		[geopos[0], geopos[1]] = this.#geographic((hit ?? q).normal, jd);
		let retFlag = 0;
		if (hit) retFlag = CENTRAL | (hit.core > 0 ? TOTAL : ANNULAR);
		else if (q.gap < Math.abs(q.core)) retFlag = NONCENTRAL | (q.core > 0 ? TOTAL : ANNULAR);
		else if (q.gap < q.penumbra) retFlag = PARTIAL;
		const { attr } = this.#solarView(jd, geopos.slice(0, 2), retFlag & (TOTAL | ANNULAR | PARTIAL));
		return { retFlag, geopos, attr };
	}

	sol_eclipse_how(jd, flags, geo) {
		const { type, attr } = this.#solarView(jd, geo);
		return { retFlag: type, attr };
	}

	// attr: umbral and penumbral magnitude, then azimuth, true and apparent altitude,
	// distance from opposition, umbral magnitude again, Saros and member.
	lun_eclipse_how(jd, flags, geo = [0, 0, 0]) {
		const vectors = this.eclipseVectors(jd),
			q = earthShadow(vectors),
			attr = Array(20).fill(0);
		attr[0] = attr[8] = Math.max(0, (q.umbra + MOON - q.r) / (2 * MOON));
		attr[1] = Math.max(0, (q.penumbra + MOON - q.r) / (2 * MOON));
		attr.splice(4, 3, ...this.#observe(jd, geo).moon);
		attr[7] = 180 - separation(vectors.sun, vectors.moon) / RAD;
		const retFlag = attr[0] >= 1 ? TOTAL : attr[0] > 0 ? PARTIAL : attr[1] > 0 ? PENUMBRAL : 0;
		[attr[9], attr[10]] = retFlag ? this.#saros(this.#lunation(jd, true), true) : [-1, -1];
		return { retFlag, attr };
	}

	// The deepest moment above the horizon. When the maximum itself is hidden,
	// this is the better of the rising and setting inside the eclipse.
	#visible(start, end, peak, altitude, depth) {
		const steps = 24;
		let rise = 0,
			set = 0,
			t = start,
			alt = altitude(t);
		for (let i = 1; i <= steps; i++) {
			const next = start + ((end - start) * i) / steps,
				value = altitude(next);
			if (alt < 0 !== value < 0) {
				const edge = root(altitude, t, next);
				if (value < 0) set = edge;
				else rise = edge;
			}
			t = next;
			alt = value;
		}
		if (altitude(peak) >= 0) return { at: peak, rise, set };
		const edges = [rise, set].filter(Boolean).sort((a, b) => depth(a) - depth(b));
		return edges.length ? { at: edges[0], rise, set } : null;
	}

	// tret: greatest visible phase, four contacts, then sunrise and sunset during the eclipse.
	sol_eclipse_when_loc(jd, flags, geo, backwards = false) {
		const look = (t) => this.#observe(t, geo);
		// A local maximum can fall on the other side of jd from the global one.
		for (const event of this.#sequence(jd - (backwards ? -0.2 : 0.2), backwards, false)) {
			const middle = event.tret[0],
				peak = minimum((t) => look(t).sep ** 2, middle - 0.2, middle + 0.2);
			if (!peak) continue;
			const top = look(peak);
			if (top.sep >= top.solar + top.limb) continue;
			const outer = (t) => {
				const q = look(t);
				return q.sep - q.solar - q.limb;
			};
			const inner = (t) => {
				const q = look(t);
				return q.sep - Math.abs(q.solar - q.core);
			};
			const tret = Array(10).fill(0);
			tret[1] = root(outer, peak - 0.2, peak);
			tret[4] = root(outer, peak, peak + 0.2);
			if (inner(peak) < 0) {
				tret[2] = root(inner, tret[1], peak);
				tret[3] = root(inner, peak, tret[4]);
			}
			const seen = this.#visible(
				tret[1],
				tret[4],
				peak,
				(t) => look(t).sun[2],
				(t) => look(t).sep
			);
			if (!seen || (backwards ? seen.at >= jd : seen.at <= jd)) continue;
			tret[0] = seen.at;
			tret[5] = seen.rise;
			tret[6] = seen.set;
			const { type, attr } = this.#solarView(seen.at, geo);
			return { retFlag: (type || PARTIAL) | VISIBLE | (seen.at === peak ? MAX_VISIBLE : 0), tret, attr };
		}
		return null;
	}

	// tret follows lun_eclipse_when, with moonrise and moonset during the eclipse in 8 and 9.
	lun_eclipse_when_loc(jd, flags, geo, backwards = false) {
		for (const event of this.#sequence(jd - (backwards ? -0.2 : 0.2), backwards, true)) {
			const tret = [...event.tret],
				peak = tret[0];
			const seen = this.#visible(
				tret[6],
				tret[7],
				peak,
				(t) => this.#observe(t, geo).moon[2],
				(t) => earthShadow(this.eclipseVectors(t)).r
			);
			if (!seen || (backwards ? seen.at >= jd : seen.at <= jd)) continue;
			tret[0] = seen.at;
			tret[8] = seen.rise;
			tret[9] = seen.set;
			const { attr } = this.lun_eclipse_how(seen.at, flags, geo);
			return { retFlag: event.retFlag | VISIBLE | (seen.at === peak ? MAX_VISIBLE : 0), tret, attr };
		}
		return null;
	}
}
