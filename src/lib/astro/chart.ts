import { findAspects } from './aspects';
import { bodyPosition, houseData, type SweBody } from './ephemeris';
import { norm360 } from './format';
import { elementOf, modeOf } from './glyphs';
import type { BodyId, Chart, ChartInput, Element, Mode, Point } from './types';

const PLANETS: [BodyId, SweBody][] = [
	['sun', 'sun'], ['moon', 'moon'], ['mercury', 'mercury'], ['venus', 'venus'], ['mars', 'mars'],
	['jupiter', 'jupiter'], ['saturn', 'saturn'], ['uranus', 'uranus'], ['neptune', 'neptune'], ['pluto', 'pluto']
];

/** The house (1 to 12) a longitude falls in, given the 12 cusps. */
export function houseOf(lon: number, cusps: number[]): number {
	for (let i = 0; i < 12; i++) {
		const start = cusps[i];
		const width = norm360(cusps[(i + 1) % 12] - start);
		if (norm360(lon - start) < width) return i + 1;
	}
	return 1;
}

const point = (id: BodyId, lon: number, speed: number): Point => {
	const l = norm360(lon);
	return { id, lon: l, speed, retrograde: speed < 0, sign: Math.floor(l / 30) % 12, house: null };
};

export function buildChart(input: ChartInput): Chart {
	const { jdUT, lat, lon, timeKnown, settings } = input;
	const z = settings.zodiac;
	const at = (b: SweBody) => bodyPosition(jdUT, b, z);

	const points: Point[] = PLANETS.map(([id, b]) => {
		const r = at(b);
		return point(id, r.lon, r.speed);
	});
	const node = at(settings.node === 'true' ? 'true-node' : 'mean-node');
	const lilith = at('mean-lilith');
	const chiron = at('chiron');
	points.push(point('node', node.lon, node.speed), point('lilith', lilith.lon, lilith.speed), point('chiron', chiron.lon, chiron.speed));

	let cusps: number[] | null = null;
	let houseSystemUsed: Chart['houseSystemUsed'] = null;
	if (timeKnown) {
		const h = houseData(jdUT, lat, lon, settings.houseSystem, z);
		cusps = h.cusps;
		houseSystemUsed = h.systemUsed;
		for (const p of points) p.house = houseOf(p.lon, cusps);
		const sun = points[0];
		const moon = points[1];
		// Day chart: the Sun is above the horizon, i.e. in the half of the zodiac behind the ASC.
		// (House numbers only say this when house 1 starts at the ASC, which Whole Sign does not.)
		const day = norm360(sun.lon - h.asc) > 180;
		const fortune = day ? h.asc + moon.lon - sun.lon : h.asc + sun.lon - moon.lon;
		const extra = [point('fortune', fortune, 0), point('vertex', h.vertex, 0), point('asc', h.asc, 0), point('mc', h.mc, 0)];
		for (const p of extra) p.house = houseOf(p.lon, cusps);
		extra[2].house = 1;
		// Cusp 10 is the MC in quadrant systems; in Whole Sign and Equal the MC can sit in house 9, 10 or 11.
		if (Math.abs(norm360(cusps[9] - h.mc)) < 1e-9) extra[3].house = 10;
		points.push(...extra);
	}

	const elements: Record<Element, BodyId[]> = { fire: [], earth: [], air: [], water: [] };
	const modes: Record<Mode, BodyId[]> = { cardinal: [], fixed: [], mutable: [] };
	for (const p of points) {
		elements[elementOf(p.sign)].push(p.id);
		modes[modeOf(p.sign)].push(p.id);
	}

	return { input, points, cusps, houseSystemUsed, aspects: findAspects(points), elements, modes, moonUncertain: !timeKnown };
}
