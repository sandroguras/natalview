// Astrocartography: where on Earth each planet was rising, setting, overhead or underfoot at a moment.
//
// At the moment of birth each planet has a place on the sky's equator (right ascension α, declination δ) and the
// Earth a turn (Greenwich sidereal time θ). A planet is overhead (MC) where the local sidereal time equals α, so
// along the meridian λ = α − θ; underfoot (IC) on the opposite meridian. It is on the horizon where its hour angle H
// satisfies cos H = −tan φ · tan δ: rising at λ = α − θ − H, setting at λ = α − θ + H. Past latitude 90° − |δ| it
// never rises or sets that day, and there the two curves meet and end. The horizon is the geometric one (no
// refraction), as astrocartography maps draw it; positions are geocentric, the planet's real place in the sky.

import { equatorialPosition, siderealTimeDeg, type SweBody } from './ephemeris';

export const MAP_PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const;
export type MapPlanet = (typeof MAP_PLANETS)[number];
/** Rising (AS), setting (DS), overhead (MC), underfoot (IC). */
export type LineKind = 'asc' | 'dsc' | 'mc' | 'ic';
export const LINE_KINDS: LineKind[] = ['asc', 'dsc', 'mc', 'ic'];

/** A place on Earth in degrees: latitude north positive, longitude east positive (−180 to 180). */
export interface GeoPoint {
	lat: number;
	lon: number;
}

export interface MapLine {
	planet: MapPlanet;
	kind: LineKind;
	/** The line as runs of points; a run ends where the line crosses the 180° meridian or leaves the map's latitudes. */
	runs: GeoPoint[][];
}

export interface PlanetSky {
	planet: MapPlanet;
	/** Right ascension and declination, degrees. */
	ra: number;
	dec: number;
}

export interface Sky {
	/** Greenwich apparent sidereal time, degrees. */
	gst: number;
	planets: PlanetSky[];
}

const RAD = Math.PI / 180;
const EARTH_KM = 6371;

/** A longitude in −180…180. */
export const norm180 = (x: number): number => ((((x + 180) % 360) + 360) % 360) - 180;

/** Where each planet is on the sky's equator, and the Earth's turn, at a moment (Julian day, UT). */
export function skyAt(jdUT: number): Sky {
	return {
		gst: siderealTimeDeg(jdUT),
		planets: MAP_PLANETS.map((planet) => ({ planet, ...equatorialPosition(jdUT, planet as SweBody) }))
	};
}

/** The longitude where a body with right ascension `ra` is overhead. */
export const overheadLon = (ra: number, gst: number): number => norm180(ra - gst);

/** The latitude past which a body with declination `dec` neither rises nor sets: 90° − |δ|. */
export const horizonLimit = (dec: number): number => 90 - Math.abs(dec);

/** The hour angle (0…180°) at which the body is on the horizon at latitude `lat`; null where it never rises or sets. */
export function horizonHourAngle(lat: number, dec: number): number | null {
	const x = -Math.tan(lat * RAD) * Math.tan(dec * RAD);
	if (x < -1 || x > 1) return null;
	return Math.acos(x) / RAD;
}

/** The latitude at which the body is on the horizon at hour angle `h` (0…180°). */
function horizonLat(h: number, dec: number): number {
	return Math.atan(-Math.cos(h * RAD) / Math.tan(dec * RAD)) / RAD;
}

export interface LineOptions {
	/** The map's latitudes; a line is cut to them. */
	latMin?: number;
	latMax?: number;
	/** Sampling step in degrees, along latitude and along hour angle. */
	step?: number;
}

/** Splits a path of points where it crosses the 180° meridian or leaves [latMin, latMax], with exact edge points. */
function cut(points: GeoPoint[], latMin: number, latMax: number): GeoPoint[][] {
	const runs: GeoPoint[][] = [];
	let run: GeoPoint[] = [];
	const inside = (p: GeoPoint) => p.lat >= latMin && p.lat <= latMax;
	const close = () => {
		if (run.length > 1) runs.push(run);
		run = [];
	};
	for (let i = 0; i < points.length; i++) {
		const b = points[i];
		if (i === 0) {
			if (inside(b)) run.push(b);
			continue;
		}
		const a = points[i - 1];
		// The edge of the map's latitudes, crossed between a and b.
		for (const edge of [latMin, latMax]) {
			if ((a.lat - edge) * (b.lat - edge) < 0) {
				const t = (edge - a.lat) / (b.lat - a.lat);
				const p = { lat: edge, lon: norm180(a.lon + t * norm180(b.lon - a.lon)) };
				if (inside(a)) {
					run.push(p);
					close();
				} else run = [p];
			}
		}
		if (!inside(b)) continue;
		const prev = run[run.length - 1];
		if (prev && Math.abs(b.lon - prev.lon) > 180) {
			// Across the 180° meridian: end at one edge of the map, start again at the other.
			const unwrapped = b.lon + (b.lon < prev.lon ? 360 : -360);
			const edgeLon = unwrapped > prev.lon ? 180 : -180;
			const t = (edgeLon - prev.lon) / (unwrapped - prev.lon);
			const lat = prev.lat + t * (b.lat - prev.lat);
			run.push({ lat, lon: edgeLon });
			close();
			run = [{ lat, lon: -edgeLon }];
		}
		run.push(b);
	}
	close();
	return runs;
}

/** One planet's rising or setting curve, from the latitude limit in the south to the one in the north. */
function horizonCurve(ra: number, dec: number, gst: number, kind: 'asc' | 'dsc', step: number): GeoPoint[] {
	const base = ra - gst;
	const sign = kind === 'asc' ? -1 : 1;
	// A body on the celestial equator rises and sets 90° from its meridian at every latitude.
	if (Math.abs(dec) < 1e-9) {
		const lon = norm180(base + sign * 90);
		return [{ lat: -89.9, lon }, { lat: 89.9, lon }];
	}
	// Sampled both ways: by hour angle (smooth where the curve turns near its end) and by latitude (smooth where it
	// runs steeply across the equator).
	const hs = new Set<number>();
	for (let h = 0; h <= 180; h += step) hs.add(h);
	hs.add(180);
	const limit = horizonLimit(dec);
	for (let lat = -limit; lat <= limit; lat += step) {
		const h = horizonHourAngle(lat, dec);
		if (h !== null) hs.add(h);
	}
	return [...hs].sort((x, y) => x - y).map((h) => ({ lat: horizonLat(h, dec), lon: norm180(base + sign * h) }));
}

/** Every planet's four lines at a moment, cut to the map's latitudes. */
export function buildLines(sky: Sky, opts: LineOptions = {}): MapLine[] {
	const { latMin = -80, latMax = 84, step = 0.5 } = opts;
	const lines: MapLine[] = [];
	for (const { planet, ra, dec } of sky.planets) {
		const mc = overheadLon(ra, sky.gst);
		for (const kind of LINE_KINDS) {
			if (kind === 'mc' || kind === 'ic') {
				const lon = kind === 'mc' ? mc : norm180(mc + 180);
				lines.push({ planet, kind, runs: [[{ lat: latMin, lon }, { lat: latMax, lon }]] });
			} else {
				lines.push({ planet, kind, runs: cut(horizonCurve(ra, dec, sky.gst, kind, step), latMin, latMax) });
			}
		}
	}
	return lines;
}

/** Great-circle distance in km between two places. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
	const dLat = (b.lat - a.lat) * RAD;
	const dLon = (b.lon - a.lon) * RAD;
	const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon / 2) ** 2;
	return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface LineDistance {
	km: number;
	/** Which way the nearest point of the line lies from the place. */
	side: 'east' | 'west';
}

/** How far a place is from the half-meridian at `lon` (pole to pole), and on which side it runs. */
function meridianDistance(p: GeoPoint, lon: number): LineDistance {
	const d = norm180(lon - p.lon);
	const side = d < 0 ? 'west' : 'east';
	// Past 90° of longitude the nearest point of a half-meridian is a pole.
	if (Math.abs(d) >= 90) return { km: (90 - Math.abs(p.lat)) * RAD * EARTH_KM, side };
	return { km: Math.asin(Math.cos(p.lat * RAD) * Math.sin(Math.abs(d) * RAD)) * EARTH_KM, side };
}

/** How far a place is from a line, along the Earth's surface, and on which side the line's nearest point lies. */
export function lineDistance(p: GeoPoint, line: MapLine): LineDistance {
	if (line.kind === 'mc' || line.kind === 'ic') return meridianDistance(p, line.runs[0][0].lon);
	let best: LineDistance = { km: Infinity, side: 'east' };
	const cos = Math.cos(p.lat * RAD);
	// In a flat frame around the place (km east, km north): exact enough within the distances that matter here.
	const xy = (q: GeoPoint) => [norm180(q.lon - p.lon) * RAD * EARTH_KM * cos, (q.lat - p.lat) * RAD * EARTH_KM] as const;
	for (const run of line.runs) {
		for (let i = 1; i < run.length; i++) {
			const a = run[i - 1];
			const b = run[i];
			const far = Math.min(distanceKm(p, a), distanceKm(p, b));
			if (far > 2500) {
				if (far < best.km) best = { km: far, side: norm180(a.lon - p.lon) < 0 ? 'west' : 'east' };
				continue;
			}
			const [ax, ay] = xy(a);
			const [bx, by] = xy(b);
			const dx = bx - ax;
			const dy = by - ay;
			const len2 = dx * dx + dy * dy;
			const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
			const nx = ax + t * dx;
			const ny = ay + t * dy;
			const km = Math.hypot(nx, ny);
			if (km < best.km) best = { km, side: nx < 0 ? 'west' : 'east' };
		}
	}
	return best;
}
