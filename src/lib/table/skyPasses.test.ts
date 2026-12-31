import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { noonJd, transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { ASPECT_ANGLES } from '$lib/astro/aspects';
import { SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import type * as Ephemeris from '$lib/astro/ephemeris';
import { bodyPosition, initEphemeris } from '$lib/astro/ephemeris';
import { TRANSIT_BODIES, type TransitBody } from '$lib/astro/transits';
import { DEFAULT_SETTINGS, type AspectType, type BodyId, type Chart, type Zodiac } from '$lib/astro/types';
import { skyPasses } from './skyPasses';

type Position = { lon: number; speed: number };

/** Records the moments asked for and can replace the sky with an invented one. */
const sky = vi.hoisted(() => ({
	asked: [] as number[],
	fake: null as ((jd: number, body: string) => { lon: number; speed: number }) | null
}));

vi.mock('$lib/astro/ephemeris', async (importOriginal) => {
	const original = await importOriginal<typeof Ephemeris>();
	return {
		...original,
		bodyPosition: (...args: Parameters<typeof original.bodyPosition>) => {
			sky.asked.push(args[0]);
			return sky.fake ? sky.fake(args[0], args[1]) : original.bodyPosition(...args);
		}
	};
});

beforeAll(async () => {
	await initEphemeris();
});
beforeEach(() => {
	sky.fake = null;
	sky.asked = [];
});

const SECOND = 1 / 86400;
const FROM = 2461000.25;
/** The natal degree of the synthetic tests, and a place that makes no aspect to it. */
const NATAL = 100;
const PARKED = 130.25;

const signed = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const norm = (d: number) => ((d % 360) + 360) % 360;

/** Saturn on an invented path, the other planets parked. */
function saturnOn(path: (jd: number) => Position): void {
	sky.fake = (jd, body) => {
		if (body !== 'saturn') return { lon: PARKED, speed: 0 };
		const { lon, speed } = path(jd);
		return { lon: norm(lon), speed };
	};
}

/** A synthetic chart: only the longitudes, the settings and whether the time is known matter here. */
function chartOf(
	lons: [BodyId, number][],
	{ disabled = [], timeKnown = true }: { disabled?: AspectType[]; timeKnown?: boolean } = {}
): Chart {
	const advanced = { disabled, orbs: {}, asteroids: [] };
	return {
		input: { jdUT: 2451545, lat: 0, lon: 0, timeKnown, settings: { ...DEFAULT_SETTINGS, advanced } },
		points: lons.map(([id, lon]) => ({
			id,
			lon,
			speed: 1,
			retrograde: false,
			sign: Math.floor(lon / 30),
			house: null
		})),
		cusps: null,
		houseSystemUsed: null,
		aspects: [],
		elements: { fire: [], earth: [], air: [], water: [] },
		modes: { cardinal: [], fixed: [], mutable: [] },
		moonUncertain: !timeKnown
	};
}
const sunChart = () => chartOf([['sun', NATAL]]);

function expectMoments(found: number[], expected: number[]): void {
	expect(found).toHaveLength(expected.length);
	expected.forEach((jd, i) => expect(Math.abs(found[i] - jd)).toBeLessThanOrEqual(SECOND));
}
const moments = (chart: Chart, from: number, until: number) => skyPasses(chart, from, until).map((p) => p.jd);

describe('a steady planet', () => {
	const DEGREES: [AspectType, number][] = [
		['conjunction', 0],
		['sextile', 60],
		['sextile', -60],
		['square', 90],
		['square', -90],
		['trine', 120],
		['trine', -120],
		['opposition', 180]
	];
	for (const speed of [0.1, -0.1]) {
		it.each(DEGREES)(`moving ${speed}° a day makes one %s at %s°`, (type, offset) => {
			const exact = FROM + 10.3;
			saturnOn((jd) => ({ lon: NATAL + offset + speed * (jd - exact), speed }));
			const passes = skyPasses(sunChart(), FROM, FROM + 40);
			expect(passes).toEqual([{ jd: expect.any(Number) as number, moving: 'saturn', natal: 'sun', type }]);
			expectMoments([passes[0].jd], [exact]);
		});
	}

	it.each([0, 0.001, 359.999, 60, 180])('is found across 0° Aries and opposite the natal degree (%s°)', (natal) => {
		const exact = FROM + 10.3;
		saturnOn((jd) => ({ lon: 0.1 * (jd - exact), speed: 0.1 }));
		const passes = skyPasses(chartOf([['sun', natal]]), FROM, FROM + 20);
		const type = natal === 60 ? 'sextile' : natal === 180 ? 'opposition' : 'conjunction';
		expect(passes.map((p) => p.type)).toEqual([type]);
		const shift = natal === 0.001 ? 0.01 : natal === 359.999 ? -0.01 : 0;
		expectMoments([passes[0].jd], [exact + shift]);
	});
});

describe('retrograde motion', () => {
	it('gives all three passes of a loop', () => {
		const middle = FROM + 100.3;
		const half = 60;
		saturnOn((jd) => {
			const x = jd - middle;
			return { lon: NATAL + 0.05 * (x ** 3 / half ** 2 - x), speed: 0.05 * ((3 * x ** 2) / half ** 2 - 1) };
		});
		expectMoments(moments(sunChart(), FROM, FROM + 200), [middle - half, middle, middle + half]);
	});

	// A station at `turn`: the planet reaches its furthest degree there and goes back (bend > 0) or forward again.
	const turn = FROM + 20.4;
	const stationAt = (degree: number, bend: number) =>
		saturnOn((jd) => ({ lon: degree - bend * (jd - turn) ** 2, speed: -2 * bend * (jd - turn) }));

	for (const bend of [0.002, -0.002]) {
		it.each([10, 0.3, 60 * SECOND])(`finds both passes %s days either side of a station (${bend})`, (days) => {
			stationAt(NATAL + bend * days ** 2, bend);
			expectMoments(moments(sunChart(), FROM, FROM + 40), [turn - days, turn + days]);
		});

		it.each([0.2, 1e-4, 1e-9])(`finds nothing when it turns %s° short (${bend})`, (short) => {
			stationAt(NATAL - Math.sign(bend) * short, bend);
			expect(skyPasses(sunChart(), FROM, FROM + 40)).toEqual([]);
		});
	}

	it('counts a station that only touches the degree once', () => {
		const touch = Math.ceil(FROM) + 5;
		saturnOn((jd) => ({ lon: NATAL - 0.002 * (jd - touch) ** 2, speed: -0.004 * (jd - touch) }));
		expectMoments(moments(sunChart(), FROM, FROM + 20), [touch]);
	});
});

describe('the interval', () => {
	it.each([0.125, -0.125])('includes its start and leaves out its end (%s° a day)', (speed) => {
		saturnOn((jd) => ({ lon: NATAL + speed * (jd - FROM), speed }));
		expect(moments(sunChart(), FROM, FROM + 5)).toEqual([FROM]);
		expect(moments(sunChart(), FROM - 5, FROM)).toEqual([]);
		expect(moments(sunChart(), FROM - 5, FROM + 5)).toHaveLength(1);
	});

	it('gives a pass on a whole Julian day once', () => {
		const exact = Math.ceil(FROM) + 3;
		saturnOn((jd) => ({ lon: NATAL + 0.125 * (jd - exact), speed: 0.125 }));
		expect(moments(sunChart(), FROM, FROM + 10)).toEqual([exact]);
	});

	it('can be empty, shorter than a day or exactly 400 days', () => {
		const exact = FROM + 0.1;
		saturnOn((jd) => ({ lon: NATAL + 0.01 * (jd - exact), speed: 0.01 }));
		expect(moments(sunChart(), FROM, FROM)).toEqual([]);
		expectMoments(moments(sunChart(), FROM, FROM + 0.2), [exact]);
		expectMoments(moments(sunChart(), FROM, FROM + 400), [exact]);
	});

	it('is refused when invalid', () => {
		const chart = sunChart();
		for (const bad of [NaN, Infinity]) {
			expect(() => skyPasses(chart, bad, FROM)).toThrow(TypeError);
			expect(() => skyPasses(chart, FROM, bad)).toThrow(TypeError);
		}
		expect(() => skyPasses(chart, FROM, FROM - 1)).toThrow(RangeError);
		expect(() => skyPasses(chart, FROM, FROM + 400.5)).toThrow(RangeError);
	});

	it('asks for no position outside the ephemeris', () => {
		sky.fake = () => ({ lon: PARKED, speed: 0 });
		skyPasses(sunChart(), SKY_FROM - 5, SKY_FROM + 5);
		skyPasses(sunChart(), SKY_UNTIL - 5, SKY_UNTIL + 5);
		expect(sky.asked.length).toBeGreaterThan(0);
		expect(sky.asked.every((jd) => jd >= SKY_FROM && jd < SKY_UNTIL)).toBe(true);
		sky.asked = [];
		expect(skyPasses(sunChart(), SKY_UNTIL, SKY_UNTIL + 5)).toEqual([]);
		expect(sky.asked).toEqual([]);
	});

	it('refuses a broken position', () => {
		sky.fake = () => ({ lon: NaN, speed: 0 });
		expect(() => skyPasses(sunChart(), FROM, FROM + 5)).toThrow('jupiter');
	});
});

describe('what is compared', () => {
	const ALL: [BodyId, number][] = (['mc', 'asc', 'node', 'chiron', 'pluto', 'uranus', 'moon', 'sun'] as const).map(
		(id) => [id, NATAL]
	);
	const natals = (timeKnown: boolean) => skyPasses(chartOf(ALL, { timeKnown }), FROM, FROM + 20).map((p) => p.natal);
	const conjunction = () => saturnOn((jd) => ({ lon: NATAL + 0.1 * (jd - FROM - 10.3), speed: 0.1 }));

	it('is the natal planets and angles, in chart order when simultaneous', () => {
		conjunction();
		expect(natals(true)).toEqual(['sun', 'moon', 'uranus', 'pluto', 'asc', 'mc']);
	});

	it('leaves out the Moon and the angles without a birth time', () => {
		conjunction();
		expect(natals(false)).toEqual(['sun', 'uranus', 'pluto']);
	});

	it('is the five slow planets only, in order of time', () => {
		sky.fake = (jd, body) => {
			const i = (TRANSIT_BODIES as readonly string[]).indexOf(body);
			expect(i).toBeGreaterThanOrEqual(0);
			return { lon: NATAL + 0.1 * (jd - FROM - 15.3 + 2 * i), speed: 0.1 };
		};
		const passes = skyPasses(sunChart(), FROM, FROM + 20);
		expect(passes.map((p) => p.moving)).toEqual([...TRANSIT_BODIES].reverse());
	});

	it('leaves out disabled aspects', () => {
		saturnOn((jd) => ({ lon: NATAL + 90 + 0.1 * (jd - FROM - 10.3), speed: 0.1 }));
		const count = (disabled: AspectType[]) =>
			skyPasses(chartOf([['sun', NATAL]], { disabled }), FROM, FROM + 20).length;
		expect(count(['trine'])).toBe(1);
		expect(count(['square'])).toBe(0);
	});
});

describe('the real sky', () => {
	const START = noonJd('2026-01-01');
	const UNTIL = START + 400;
	const TARGETS: BodyId[] = [
		'sun',
		'moon',
		'mercury',
		'venus',
		'mars',
		'jupiter',
		'saturn',
		'uranus',
		'neptune',
		'pluto',
		'asc',
		'mc'
	];

	/** Degrees from each exact place of an aspect, signed. */
	const gaps = (lon: number, natal: number, angle: number) =>
		(angle % 180 === 0 ? [angle] : [angle, -angle]).map((offset) => signed(lon - natal - offset));

	it('finds the three Saturn passes over 0° Aries in 2025 and 2026', () => {
		const from = noonJd('2025-04-01');
		const passes = skyPasses(chartOf([['sun', 0]]), from, from + 365).filter(
			(p) => p.moving === 'saturn' && p.type === 'conjunction'
		);
		expect(passes).toHaveLength(3);
		['2025-05-25', '2025-09-01', '2026-02-14'].forEach((d, i) =>
			expect(Math.abs(passes[i].jd - noonJd(d))).toBeLessThanOrEqual(1)
		);
	});

	it.each<Zodiac>(['tropical', 'sidereal-lahiri'])(
		'is exact to a second and complete (%s)',
		(zodiac) => {
			const chart = transitTestChart(true, zodiac);
			const natalLon = (id: BodyId) => chart.points.find((p) => p.id === id)!.lon;
			const passes = skyPasses(chart, START, UNTIL);
			expect(passes.length).toBeGreaterThan(0);
			for (let i = 1; i < passes.length; i++) expect(passes[i].jd).toBeGreaterThanOrEqual(passes[i - 1].jd);

			// The planet is on opposite sides of the exact degree a second before and a second after.
			for (const { jd, moving, natal, type } of passes) {
				const angle = ASPECT_ANGLES.find(([t]) => t === type)![1];
				const at = (t: number) =>
					gaps(bodyPosition(t, moving as TransitBody, zodiac).lon, natalLon(natal), angle);
				const before = at(jd - SECOND);
				const after = at(jd + SECOND);
				expect(before.some((gap, i) => gap * after[i] < 0 && Math.abs(gap) < 0.001)).toBe(true);
			}

			// An independent scan, four times a day, meets the same passes.
			const scanned: string[] = [];
			for (const moving of TRANSIT_BODIES) {
				const lons = Array.from({ length: 1601 }, (_, i) => bodyPosition(START + i / 4, moving, zodiac).lon);
				for (const natal of TARGETS) {
					for (const [type, angle] of ASPECT_ANGLES) {
						for (let i = 1; i < lons.length; i++) {
							const after = gaps(lons[i], natalLon(natal), angle);
							gaps(lons[i - 1], natalLon(natal), angle).forEach((gap, k) => {
								if (gap > 0 !== after[k] > 0 && Math.abs(gap - after[k]) < 180)
									scanned.push(`${moving} ${type} ${natal}`);
							});
						}
					}
				}
			}
			expect(passes.map((p) => `${p.moving} ${p.type} ${p.natal}`).sort()).toEqual(scanned.sort());
		},
		20_000
	);

	it('reaches the last minute of the ephemeris', () => {
		const chart = transitTestChart();
		expect(() => skyPasses(chart, SKY_UNTIL - 30, SKY_UNTIL + 5)).not.toThrow();
	});

	it('is sampled once a day per planet, with a little more for each station and pass', () => {
		const chart = transitTestChart();
		sky.asked = [];
		const passes = skyPasses(chart, START, UNTIL);
		const daily = TRANSIT_BODIES.length * 402;
		const stations = TRANSIT_BODIES.length * 4;
		expect(sky.asked.length).toBeLessThanOrEqual(daily + (stations + passes.length) * 22);
	});
});
