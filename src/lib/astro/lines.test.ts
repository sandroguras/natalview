import { beforeAll, describe, expect, it } from 'vitest';
import { Body, EquatorFromVector, GeoVector, MakeTime, RotateVector, Rotation_EQJ_EQD, SetDeltaTFunction, SiderealTime } from 'astronomy-engine';
import { deltaTSeconds, initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';
import {
	buildLines, distanceKm, horizonHourAngle, horizonLimit, lineDistance, MAP_PLANETS, norm180, skyAt, type GeoPoint, type MapLine, type MapPlanet
} from './lines';

beforeAll(async () => {
	await initEphemeris();
	// One ΔT for both engines, as in crosscheck.ts: their own extrapolations differ by minutes in later centuries,
	// which would show as a fake Moon mismatch. Astronomy Engine passes days since J2000 UT.
	SetDeltaTFunction((ut: number) => deltaTSeconds(ut + 2451545));
});

const BODY: Record<MapPlanet, Body> = {
	sun: Body.Sun, moon: Body.Moon, mercury: Body.Mercury, venus: Body.Venus, mars: Body.Mars, jupiter: Body.Jupiter,
	saturn: Body.Saturn, uranus: Body.Uranus, neptune: Body.Neptune, pluto: Body.Pluto
};

/** Invented moments (UT) across the supported years; nobody's birth. */
const MOMENTS: [number, number, number, number][] = [
	[1803, 2, 11, 6.25], [1958, 9, 30, 23.9], [1991, 6, 21, 12.6667], [2024, 12, 31, 0.05], [2391, 7, 4, 17.5]
];

/** Astronomy Engine's own view, geocentric and of date: hour angle and altitude of a body at a place, degrees. */
function independent(planet: MapPlanet, y: number, m: number, d: number, h: number, p: GeoPoint) {
	const date = new Date(Date.UTC(y, m - 1, d) + h * 3600_000);
	const time = MakeTime(date);
	const eq = EquatorFromVector(RotateVector(Rotation_EQJ_EQD(time), GeoVector(BODY[planet], time, true)));
	const ha = norm180(SiderealTime(time) * 15 + p.lon - eq.ra * 15);
	const RAD = Math.PI / 180;
	const alt = Math.asin(Math.sin(p.lat * RAD) * Math.sin(eq.dec * RAD) + Math.cos(p.lat * RAD) * Math.cos(eq.dec * RAD) * Math.cos(ha * RAD)) / RAD;
	return { ha, alt };
}

/** A few points along a line, away from the cut ends. */
function pointsOn(line: MapLine): GeoPoint[] {
	const out: GeoPoint[] = [];
	for (const run of line.runs) for (let i = 1; i < run.length - 1; i += Math.max(1, Math.floor(run.length / 7))) out.push(run[i]);
	return out;
}

describe('astrocartography lines, checked against Astronomy Engine', () => {
	// Astronomy Engine models Date only from year 1 to 9999 and its Pluto is good to a few arcseconds; 0.02° of hour
	// angle is about 2 km on the ground.
	it.each(MOMENTS)('%i-%i-%i %f UT: every planet overhead on MC, underfoot on IC, on the horizon on AS and DS', (y, m, d, h) => {
		const lines = buildLines(skyAt(julianDayUT(y, m, d, h)));
		expect(lines).toHaveLength(40);
		for (const line of lines) {
			for (const p of pointsOn(line)) {
				const { ha, alt } = independent(line.planet, y, m, d, h, p);
				const where = `${line.planet} ${line.kind} at ${p.lat.toFixed(2)},${p.lon.toFixed(2)}`;
				if (line.kind === 'mc') expect(Math.abs(ha), where).toBeLessThan(0.02);
				if (line.kind === 'ic') expect(180 - Math.abs(ha), where).toBeLessThan(0.02);
				if (line.kind === 'asc' || line.kind === 'dsc') {
					expect(Math.abs(alt), where).toBeLessThan(0.02);
					// Rising in the east (hour angle negative), setting in the west.
					if (Math.abs(ha) > 0.5 && Math.abs(ha) < 179.5) expect(Math.sign(ha), where).toBe(line.kind === 'asc' ? -1 : 1);
				}
			}
		}
	});
});

describe('the lines', () => {
	it('has four lines for each of the ten planets', () => {
		const lines = buildLines(skyAt(julianDayUT(1991, 6, 21, 12.6667)));
		for (const planet of MAP_PLANETS) expect(lines.filter((l) => l.planet === planet).map((l) => l.kind)).toEqual(['asc', 'dsc', 'mc', 'ic']);
	});

	it('draws MC and IC on opposite meridians', () => {
		for (const [y, m, d, h] of MOMENTS) {
			const lines = buildLines(skyAt(julianDayUT(y, m, d, h)));
			for (const planet of MAP_PLANETS) {
				const mc = lines.find((l) => l.planet === planet && l.kind === 'mc')!.runs[0][0].lon;
				const ic = lines.find((l) => l.planet === planet && l.kind === 'ic')!.runs[0][0].lon;
				expect(Math.abs(Math.abs(norm180(mc - ic)) - 180)).toBeLessThan(1e-9);
			}
		}
	});

	it('stops the rising and setting lines where the planet no longer rises or sets', () => {
		expect(horizonLimit(23.4)).toBeCloseTo(66.6, 6);
		expect(horizonHourAngle(70, 23.4)).toBeNull();
		expect(horizonHourAngle(60, 23.4)).not.toBeNull();
		const sky = skyAt(julianDayUT(1991, 6, 21, 12.6667));
		const lines = buildLines(sky, { latMin: -89, latMax: 89 });
		for (const { planet, dec } of sky.planets) {
			for (const kind of ['asc', 'dsc'] as const) {
				const lats = lines.find((l) => l.planet === planet && l.kind === kind)!.runs.flat().map((p) => Math.abs(p.lat));
				expect(Math.max(...lats), `${planet} ${kind}`).toBeLessThanOrEqual(horizonLimit(dec) + 1e-6);
				expect(Math.max(...lats), `${planet} ${kind}`).toBeGreaterThan(horizonLimit(dec) - 0.01);
			}
		}
	});

	it('keeps every point on the map, splits at the 180° meridian, and cuts at the map edges', () => {
		for (const [y, m, d, h] of MOMENTS) {
			for (const line of buildLines(skyAt(julianDayUT(y, m, d, h)))) {
				for (const run of line.runs) {
					expect(run.length).toBeGreaterThan(1);
					for (const p of run) {
						expect(p.lat).toBeGreaterThanOrEqual(-80);
						expect(p.lat).toBeLessThanOrEqual(84);
						expect(Math.abs(p.lon)).toBeLessThanOrEqual(180);
					}
					for (let i = 1; i < run.length; i++) expect(Math.abs(run[i].lon - run[i - 1].lon), `${line.planet} ${line.kind}`).toBeLessThan(20);
				}
			}
		}
	});
});

describe('distances', () => {
	it('measures great circles', () => {
		// One degree of latitude, and a quarter of the equator.
		expect(distanceKm({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(111.19, 1);
		expect(distanceKm({ lat: 0, lon: 0 }, { lat: 0, lon: 90 })).toBeCloseTo(10007.5, 0);
	});

	it('measures to an overhead line, with its side', () => {
		const line: MapLine = { planet: 'venus', kind: 'mc', runs: [[{ lat: -80, lon: 10 }, { lat: 84, lon: 10 }]] };
		expect(lineDistance({ lat: 0, lon: 9 }, line).km).toBeCloseTo(111.19, 0);
		expect(lineDistance({ lat: 0, lon: 9 }, line).side).toBe('east');
		expect(lineDistance({ lat: 60, lon: 12 }, line).side).toBe('west');
		// At 60° north a degree of longitude is about half as wide.
		expect(lineDistance({ lat: 60, lon: 12 }, line).km).toBeCloseTo(111.13, 0);
	});

	it('measures to a rising line close to the exact distance', () => {
		const sky = skyAt(julianDayUT(1991, 6, 21, 12.6667));
		const line = buildLines(sky).find((l) => l.planet === 'venus' && l.kind === 'asc')!;
		const on = line.runs[0][Math.floor(line.runs[0].length / 2)];
		expect(lineDistance(on, line).km).toBeLessThan(1);
		// 2° of longitude east of a point on the line: within the distance to that point, and not far below it.
		const off = { lat: on.lat, lon: norm180(on.lon + 2) };
		const toPoint = distanceKm(off, on);
		const d = lineDistance(off, line).km;
		expect(d).toBeLessThanOrEqual(toPoint + 0.5);
		expect(d).toBeGreaterThan(toPoint * 0.3);
		expect(lineDistance(off, line).side).toBe('west');
	});
});
