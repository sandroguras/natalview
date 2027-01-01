import { findAspects } from './aspects';
import { bodyPosition, houseData, type SweBody } from './ephemeris';
import { norm360 } from './format';
import { elementOf, modeOf } from './glyphs';
import { ASTEROIDS, type BodyId, type Chart, type ChartInput, type Element, type Mode, type Point } from './types';

const PLANETS: [BodyId, SweBody][] = [
	['sun', 'sun'],
	['moon', 'moon'],
	['mercury', 'mercury'],
	['venus', 'venus'],
	['mars', 'mars'],
	['jupiter', 'jupiter'],
	['saturn', 'saturn'],
	['uranus', 'uranus'],
	['neptune', 'neptune'],
	['pluto', 'pluto']
];

/** The house (1 to 12) a longitude falls in, given the 12 cusps. */
export function houseOf(lon: number, cusps: number[]): number {
	// Campanus and Regiomontanus can run backwards inside the polar circles.
	// The arc from the first cusp to its opposite spans one half-turn.
	const direction = norm360(cusps[3] - cusps[0]) > 180 ? -1 : 1;
	for (let i = 0; i < 12; i++) {
		const start = cusps[i];
		const width = norm360(direction * (cusps[(i + 1) % 12] - start));
		if (norm360(direction * (lon - start)) < width) return i + 1;
	}
	return 1;
}

const point = (id: BodyId, lon: number, speed: number, retrograde = speed < 0): Point => {
	const l = norm360(lon);
	return { id, lon: l, speed, retrograde, sign: Math.floor(l / 30) % 12, house: null };
};

/** One minute, in days: the step for measuring how fast the ASC, MC and Vertex turn. */
const ANGLE_STEP = 1 / 1440;
/** Degrees per day from two longitudes one step apart, across 0° Aries either way. */
const turnRate = (from: number, to: number) => (((((to - from) % 360) + 540) % 360) - 180) / ANGLE_STEP;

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
	points.push(
		point('node', node.lon, node.speed),
		point('lilith', lilith.lon, lilith.speed),
		point('chiron', chiron.lon, chiron.speed)
	);
	for (const id of ASTEROIDS) {
		if (!settings.advanced?.asteroids.includes(id)) continue;
		const r = at(id);
		points.push(point(id, r.lon, r.speed));
	}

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
		// These four turn with the Earth, so they move faster than anything else and decide whether their aspects are
		// applying. They are never shown as retrograde.
		const next = houseData(jdUT + ANGLE_STEP, lat, lon, settings.houseSystem, z, jdUT);
		const ascSpeed = turnRate(h.asc, next.asc);
		const fortuneSpeed = day ? ascSpeed + moon.speed - sun.speed : ascSpeed + sun.speed - moon.speed;
		const extra = [
			point('fortune', fortune, fortuneSpeed, false),
			point('vertex', h.vertex, turnRate(h.vertex, next.vertex), false),
			point('asc', h.asc, ascSpeed, false),
			point('mc', h.mc, turnRate(h.mc, next.mc), false)
		];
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

	const aspects = findAspects(points, settings.advanced);
	return { input, points, cusps, houseSystemUsed, aspects, elements, modes, moonUncertain: !timeKnown };
}
