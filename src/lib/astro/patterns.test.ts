import { describe, expect, it } from 'vitest';
import { findAspects } from './aspects';
import { findPatterns, type Pattern, type PatternKind } from './patterns';
import {
	DEFAULT_SETTINGS,
	ROW_ORDER,
	type AdvancedSettings,
	type AspectType,
	type BodyId,
	type Chart,
	type Point
} from './types';

type Sky = Partial<Record<BodyId, number>>;

const PLANETS = ROW_ORDER.slice(0, 10);
const NONE: AdvancedSettings = { disabled: [], orbs: {}, asteroids: [] };

/** A synthetic chart: only the longitudes matter, and the aspects come from the real aspect finder. */
function chartOf(sky: Sky, advanced: AdvancedSettings = NONE): Chart {
	const points = ROW_ORDER.flatMap((id): Point[] => {
		const lon = sky[id];
		if (lon === undefined) return [];
		return [{ id, lon, speed: 1, retrograde: false, sign: Math.floor(lon / 30), house: null }];
	});
	return {
		input: { jdUT: 2451545, lat: 0, lon: 0, timeKnown: true, settings: { ...DEFAULT_SETTINGS, advanced } },
		points,
		cusps: null,
		houseSystemUsed: null,
		aspects: findAspects(points, advanced),
		elements: { fire: [], earth: [], air: [], water: [] },
		modes: { cardinal: [], fixed: [], mutable: [] },
		moonUncertain: false
	};
}

/** Longitudes for the Sun, the Moon, Mercury and so on. */
const skyOf = (lons: number[]): Sky =>
	Object.fromEntries(lons.map((lon, i) => [PLANETS[i], ((lon % 360) + 360) % 360]));

const ids = (patterns: Pattern[]) => patterns.map((p) => p.id);
const kinds = (patterns: Pattern[]) => patterns.map((p) => p.kind);

function counts(patterns: Pattern[]): Partial<Record<PatternKind, number>> {
	const out: Partial<Record<PatternKind, number>> = {};
	for (const { kind } of patterns) out[kind] = (out[kind] ?? 0) + 1;
	return out;
}

interface Case {
	kind: PatternKind;
	lons: number[];
	/** Everything the exact figure contains, itself included. */
	contains: Partial<Record<PatternKind, number>>;
	/** How many links of each angle the figure needs. */
	angles: Record<number, number>;
}

const CASES: Case[] = [
	{ kind: 'grandTrine', lons: [0, 120, 240], contains: { grandTrine: 1 }, angles: { 120: 3 } },
	{ kind: 'tSquare', lons: [0, 90, 180], contains: { tSquare: 1 }, angles: { 90: 2, 180: 1 } },
	{ kind: 'grandCross', lons: [0, 90, 180, 270], contains: { grandCross: 1 }, angles: { 90: 4, 180: 2 } },
	{ kind: 'yod', lons: [0, 60, 210], contains: { yod: 1 }, angles: { 60: 1, 150: 2 } },
	{
		kind: 'kite',
		lons: [0, 120, 240, 180],
		contains: { kite: 1, grandTrine: 1, wedge: 2, minorTrine: 1 },
		angles: { 60: 2, 120: 3, 180: 1 }
	},
	{
		kind: 'mysticRectangle',
		lons: [0, 60, 180, 240],
		contains: { mysticRectangle: 1, wedge: 4 },
		angles: { 60: 2, 120: 2, 180: 2 }
	},
	{ kind: 'pentagram', lons: [0, 72, 144, 216, 288], contains: { pentagram: 1 }, angles: { 72: 5, 144: 5 } },
	{
		kind: 'hexagram',
		lons: [0, 60, 120, 180, 240, 300],
		contains: { hexagram: 1, kite: 6, mysticRectangle: 3, cradle: 6, grandTrine: 2, wedge: 12, minorTrine: 6 },
		angles: { 60: 6, 120: 6, 180: 3 }
	},
	{ kind: 'minorTrine', lons: [0, 60, 120], contains: { minorTrine: 1 }, angles: { 60: 2, 120: 1 } },
	{
		kind: 'cradle',
		lons: [0, 60, 120, 180],
		contains: { cradle: 1, wedge: 2, minorTrine: 2 },
		angles: { 60: 3, 120: 2, 180: 1 }
	},
	{ kind: 'hammer', lons: [0, 90, 225], contains: { hammer: 1 }, angles: { 90: 1, 135: 2 } },
	{
		kind: 'boomerang',
		lons: [0, 60, 210, 30],
		contains: { boomerang: 1, yod: 1 },
		angles: { 60: 1, 150: 2, 180: 1 }
	},
	{ kind: 'wedge', lons: [0, 60, 180], contains: { wedge: 1 }, angles: { 60: 1, 120: 1, 180: 1 } }
];

describe.each(CASES)('$kind', ({ kind, lons, contains, angles }) => {
	const patterns = findPatterns(chartOf(skyOf(lons)));

	it('is found once, along with only the smaller figures inside it', () => {
		expect(counts(patterns)).toEqual(contains);
	});

	it('lists its members and exactly the links it needs', () => {
		const pattern = patterns.find((p) => p.kind === kind)!;
		expect(pattern.bodies).toEqual(PLANETS.slice(0, lons.length));
		expect(pattern.id).toBe(`${kind}:${pattern.bodies.join('-')}`);
		const tally: Record<number, number> = {};
		for (const { angle } of pattern.edges) tally[angle] = (tally[angle] ?? 0) + 1;
		expect(tally).toEqual(angles);
		const pairs = pattern.edges.map(({ a, b }) => PLANETS.indexOf(a) * 10 + PLANETS.indexOf(b));
		expect(pairs).toEqual([...new Set(pairs)].sort((x, y) => x - y));
		for (const { a, b, orb } of pattern.edges) {
			expect(PLANETS.indexOf(a)).toBeLessThan(PLANETS.indexOf(b));
			expect(orb).toBeCloseTo(0, 9);
		}
	});

	it('is the same anywhere on the wheel and in the mirror', () => {
		for (const by of [30, 123.45, 299.7, 359.9]) {
			expect(ids(findPatterns(chartOf(skyOf(lons.map((l) => l + by)))))).toEqual(ids(patterns));
			expect(ids(findPatterns(chartOf(skyOf(lons.map((l) => by - l)))))).toEqual(ids(patterns));
		}
	});

	it('does not depend on which planet holds which place', () => {
		for (let shift = 1; shift < lons.length; shift++) {
			const moved = [...lons.slice(shift), ...lons.slice(0, shift)];
			expect(counts(findPatterns(chartOf(skyOf(moved))))).toEqual(contains);
		}
	});

	it('needs every one of its major aspects', () => {
		const majors: [AspectType, number][] = [
			['sextile', 60],
			['square', 90],
			['trine', 120],
			['opposition', 180]
		];
		for (const [type, angle] of majors) {
			const left = kinds(findPatterns(chartOf(skyOf(lons), { ...NONE, disabled: [type] })));
			expect(left.includes(kind)).toBe(!(angle in angles));
		}
	});

	it('disappears without the minor angles only if it uses them', () => {
		const minor = [72, 135, 144, 150].some((angle) => angle in angles);
		for (const orb of [0, -1, NaN]) {
			expect(kinds(findPatterns(chartOf(skyOf(lons)), orb)).includes(kind)).toBe(!minor);
		}
	});
});

describe('orbs', () => {
	it('takes the major orbs from the chart, up to and including the limit', () => {
		const at = (jupiter: number, advanced?: AdvancedSettings) =>
			ids(findPatterns(chartOf({ mars: 0, jupiter, saturn: 240 }, advanced)));
		expect(at(127)).toEqual(['grandTrine:mars-jupiter-saturn']);
		expect(at(127.01)).toEqual([]);
		const narrow = { ...NONE, orbs: { trine: 3 } };
		expect(at(123, narrow)).toEqual(['grandTrine:mars-jupiter-saturn']);
		expect(at(123.5, narrow)).toEqual([]);
		expect(at(130, { ...NONE, orbs: { trine: 10 } })).toEqual(['grandTrine:mars-jupiter-saturn']);
	});

	it('reports the orbs of the chart’s aspects', () => {
		const [pattern] = findPatterns(chartOf({ mars: 0, jupiter: 123, saturn: 240 }));
		expect(pattern.edges).toEqual([
			{ a: 'mars', b: 'jupiter', angle: 120, orb: 3 },
			{ a: 'mars', b: 'saturn', angle: 120, orb: 0 },
			{ a: 'jupiter', b: 'saturn', angle: 120, orb: 3 }
		]);
	});

	it('takes the minor orb as given, up to and including the limit', () => {
		const yod = (saturn: number, orb?: number) =>
			kinds(findPatterns(chartOf({ mars: 0, jupiter: 60, saturn }), orb)).includes('yod');
		expect(yod(208)).toBe(true);
		expect(yod(207.99)).toBe(false);
		expect(yod(208, 1)).toBe(false);
		expect(yod(209, 1)).toBe(true);
		expect(yod(207, 3)).toBe(true);
	});

	it.each<[PatternKind, number[], number[]]>([
		['pentagram', [0, 72, 144, 216, 290], [0, 72, 144, 216, 290.1]],
		['hammer', [0, 90, 227], [0, 90, 227.1]],
		['boomerang', [0, 60, 212, 32], [0, 60, 212.1, 32]]
	])('keeps a %s at the edge of the minor orb and drops it beyond', (kind, inside, outside) => {
		expect(kinds(findPatterns(chartOf(skyOf(inside))))).toContain(kind);
		expect(kinds(findPatterns(chartOf(skyOf(outside))))).not.toContain(kind);
	});

	it('keeps the edge of the minor orb wherever the figure sits', () => {
		for (let by = 0; by < 360; by += 7.3) {
			const sky = { mars: by % 360, jupiter: (60 + by) % 360, saturn: (208 + by) % 360 };
			expect(ids(findPatterns(chartOf(sky)))).toEqual(['yod:mars-jupiter-saturn']);
		}
	});

	it('holds the opposition of a boomerang to its major orb', () => {
		const at = (uranus: number) => kinds(findPatterns(chartOf({ mars: 0, jupiter: 60, saturn: 210, uranus })));
		expect(at(38)).toEqual(['boomerang', 'yod']);
		expect(at(39)).toEqual(['yod']);
	});

	it('keeps minor angles that a wide major orb also reaches', () => {
		const wide = { ...NONE, orbs: { sextile: 15, trine: 15 } };
		expect(kinds(findPatterns(chartOf(skyOf([0, 90, 225]), wide)))).toContain('hammer');
		expect(kinds(findPatterns(chartOf(skyOf([0, 72, 144, 216, 288]), wide)))).toContain('pentagram');
	});
});

describe('false positives', () => {
	it('never folds a figure, however wide the orbs', () => {
		const chart = chartOf({ mars: 0, jupiter: 80, saturn: 160 }, { ...NONE, orbs: { trine: 45 } });
		expect(chart.aspects.map((a) => a.type)).toEqual(['trine', 'trine', 'trine']);
		expect(findPatterns(chart)).toEqual([]);
	});

	it('does not close a figure through planets that share a place', () => {
		expect(findPatterns(chartOf(skyOf([0, 90, 0, 90])))).toEqual([]);
		expect(findPatterns(chartOf(skyOf([0, 72, 144, 216, 72])))).toEqual([]);
		expect(counts(findPatterns(chartOf(skyOf([0, 60, 120, 60]))))).toEqual({ minorTrine: 2 });
		expect(findPatterns(chartOf(skyOf(PLANETS.map(() => 15))))).toEqual([]);
	});

	it('gives planets that share a place a figure each', () => {
		expect(ids(findPatterns(chartOf({ sun: 0, moon: 0, mars: 120, jupiter: 240 })))).toEqual([
			'grandTrine:sun-mars-jupiter',
			'grandTrine:moon-mars-jupiter'
		]);
	});

	it('leaves out the angles, the nodes and every other point', () => {
		for (const id of ROW_ORDER.slice(10)) {
			expect(findPatterns(chartOf({ mars: 0, jupiter: 120, [id]: 240 }))).toEqual([]);
			expect(findPatterns(chartOf({ mars: 0, jupiter: 60, [id]: 210 }))).toEqual([]);
		}
	});

	it('finds nothing in an empty chart', () => {
		expect(findPatterns(chartOf({}))).toEqual([]);
	});
});

describe('T-squares and grand crosses', () => {
	it('hides the T-squares of every cross when a corner is shared', () => {
		const sky = { sun: 0, moon: 0, mars: 90, jupiter: 180, saturn: 270 };
		expect(ids(findPatterns(chartOf(sky)))).toEqual([
			'grandCross:sun-mars-jupiter-saturn',
			'grandCross:moon-mars-jupiter-saturn'
		]);
	});

	it('keeps a T-square that is not part of the cross', () => {
		const sky = { mars: 0, jupiter: 90, saturn: 180, uranus: 270, venus: 25, neptune: 115, pluto: 205 };
		const found = findPatterns(chartOf(sky)).filter((p) => p.kind === 'tSquare' || p.kind === 'grandCross');
		expect(ids(found)).toEqual(['grandCross:mars-jupiter-saturn-uranus', 'tSquare:venus-neptune-pluto']);
	});
});

describe('order and duplicates', () => {
	const chart = chartOf(skyOf([0, 60, 120, 180, 240, 300, 90, 210, 72, 144]));
	const expected = findPatterns(chart);

	it('lists every figure once', () => {
		expect(expected.length).toBeGreaterThan(30);
		expect(new Set(ids(expected)).size).toBe(expected.length);
	});

	it('gives the same answer for shuffled, reversed and repeated input', () => {
		const flipped = chart.aspects.map((x) => ({ ...x, a: x.b, b: x.a }));
		expect(findPatterns({ ...chart, points: [...chart.points].reverse() })).toEqual(expected);
		expect(findPatterns({ ...chart, aspects: [...chart.aspects].reverse() })).toEqual(expected);
		expect(findPatterns({ ...chart, aspects: [...flipped, ...chart.aspects] })).toEqual(expected);
	});

	it('ignores an aspect to a planet the chart does not place', () => {
		const grand = chartOf(skyOf([0, 120, 240]));
		expect(findPatterns({ ...grand, points: grand.points.slice(0, 2) })).toEqual([]);
	});
});
