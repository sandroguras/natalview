import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart, houseOf } from './chart';
import { initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';
import { DEFAULT_SETTINGS, ROW_ORDER, type Chart } from './types';

const london = (hour: number, timeKnown = true) =>
	buildChart({
		jdUT: julianDayUT(2000, 1, 1, hour),
		lat: 51.5074,
		lon: -0.1278,
		timeKnown,
		settings: DEFAULT_SETTINGS
	});
const lonOf = (c: Chart, id: string) => c.points.find((x) => x.id === id)!.lon;
const norm = (x: number) => ((x % 360) + 360) % 360;

beforeAll(async () => {
	await initEphemeris();
});

describe('buildChart', () => {
	it.each(['campanus', 'regiomontanus'] as const)(
		'assigns descending polar %s cusps and their interiors',
		(houseSystem) => {
			const chart = buildChart({
				jdUT: 2451545,
				lat: 75,
				lon: 0,
				timeKnown: true,
				settings: { ...DEFAULT_SETTINGS, houseSystem }
			});
			const cusps = chart.cusps!;
			expect(norm(cusps[3] - cusps[0])).toBeGreaterThan(180);
			for (const [i, start] of cusps.entries()) {
				const arc = norm(start - cusps[(i + 1) % 12]);
				expect(houseOf(start, cusps)).toBe(i + 1);
				expect(houseOf(norm(start - arc / 2), cusps)).toBe(i + 1);
			}
		}
	);

	it('returns all 17 points in row order with 12 cusps', () => {
		const c = london(12);
		expect(c.points.map((x) => x.id)).toEqual(ROW_ORDER);
		expect(c.cusps).toHaveLength(12);
		expect(c.points[0].sign).toBe(9); // Sun in Capricorn
		expect(c.points.find((x) => x.id === 'asc')!.house).toBe(1);
		expect(c.points.find((x) => x.id === 'mc')!.house).toBe(10);
	});

	it('drops time-dependent points when the birth time is unknown', () => {
		const c = london(12, false);
		expect(c.points).toHaveLength(13);
		expect(c.points.map((x) => x.id)).not.toContain('asc');
		expect(c.cusps).toBeNull();
		expect(c.houseSystemUsed).toBeNull();
		expect(c.moonUncertain).toBe(true);
		expect(c.points.every((x) => x.house === null)).toBe(true);
	});

	it('uses the day formula for Fortune at noon', () => {
		const c = london(12);
		expect(lonOf(c, 'fortune')).toBeCloseTo(norm(lonOf(c, 'asc') + lonOf(c, 'moon') - lonOf(c, 'sun')), 9);
	});

	it('uses the night formula for Fortune at midnight', () => {
		const c = london(0);
		expect(c.points[0].house).toBeLessThanOrEqual(6);
		expect(lonOf(c, 'fortune')).toBeCloseTo(norm(lonOf(c, 'asc') + lonOf(c, 'sun') - lonOf(c, 'moon')), 9);
	});

	it('falls back to Porphyry in Tromsø', () => {
		const c = buildChart({
			jdUT: julianDayUT(2000, 1, 1, 12),
			lat: 69.6492,
			lon: 18.9553,
			timeKnown: true,
			settings: DEFAULT_SETTINGS
		});
		expect(c.houseSystemUsed).toBe('porphyry');
	});

	it('tallies every point into one element and one mode', () => {
		const c = london(12);
		const sum = (r: Record<string, string[]>) => Object.values(r).reduce((n, v) => n + v.length, 0);
		expect(sum(c.elements)).toBe(c.points.length);
		expect(sum(c.modes)).toBe(c.points.length);
	});

	it('turns the ASC and MC forward with the Earth and never marks the angle points retrograde', () => {
		for (const hour of [0, 6, 12, 18]) {
			const c = london(hour);
			const at = (id: string) => c.points.find((x) => x.id === id)!;
			expect(at('asc').speed).toBeGreaterThan(100);
			expect(at('mc').speed).toBeGreaterThan(250);
			expect(at('mc').speed).toBeLessThan(500);
			for (const id of ['fortune', 'vertex', 'asc', 'mc']) expect(at(id).retrograde).toBe(false);
		}
	});

	it('marks each aspect applying exactly when its orb is smaller a few seconds later', () => {
		const SECONDS = 10 / 86400;
		const places = [
			[51.5074, -0.1278],
			[47.009, 28.8594],
			[-33.8688, 151.2093]
		];
		let angleAspects = 0;
		for (const [lat, lon] of places) {
			for (const hour of [1, 5, 9, 13, 17, 21]) {
				const input = {
					jdUT: julianDayUT(1990, 3, 14, hour),
					lat,
					lon,
					timeKnown: true,
					settings: DEFAULT_SETTINGS
				};
				const now = buildChart(input);
				const later = buildChart({ ...input, jdUT: input.jdUT + SECONDS });
				for (const a of now.aspects) {
					if (a.orb < 0.1) continue; // could pass exact within the step
					const b = later.aspects.find((x) => x.a === a.a && x.b === a.b && x.type === a.type);
					if (!b) continue; // left its orb within the step
					if ([a.a, a.b].some((id) => ['asc', 'mc', 'vertex', 'fortune'].includes(id))) angleAspects++;
					expect(a.applying, `${a.a} ${a.type} ${a.b}`).toBe(b.orb < a.orb);
				}
			}
		}
		expect(angleAspects).toBeGreaterThan(20);
	});

	it('uses the node type it is asked for (mean by default)', () => {
		const t = london(12);
		expect(DEFAULT_SETTINGS.node).toBe('mean');
		const tr = buildChart({ ...t.input, settings: { ...DEFAULT_SETTINGS, node: 'true' } });
		expect(lonOf(t, 'node')).not.toBeCloseTo(lonOf(tr, 'node'), 3);
	});
});

describe('house systems where cusp 10 is not the MC', () => {
	const ws = (hour: number) =>
		buildChart({
			jdUT: julianDayUT(2000, 6, 1, hour),
			lat: 51.5,
			lon: -0.13,
			timeKnown: true,
			settings: { ...DEFAULT_SETTINGS, houseSystem: 'whole-sign' }
		});

	it('puts the MC in the whole-sign house it falls in', () => {
		const c = ws(0);
		expect(c.points.find((p) => p.id === 'mc')!.house).toBe(11);
	});

	it('decides day or night for Fortune from the horizon, not the house number', () => {
		const c = ws(4); // Sun just above the ASC, so above the horizon, but in whole-sign house 1
		expect(c.points[0].house).toBe(1);
		expect(lonOf(c, 'fortune')).toBeCloseTo(norm(lonOf(c, 'asc') + lonOf(c, 'moon') - lonOf(c, 'sun')), 9);
	});
});

describe('houseOf', () => {
	const cusps = Array.from({ length: 12 }, (_, i) => (100 + i * 30) % 360);
	it('finds the house between two cusps', () => {
		expect(houseOf(100, cusps)).toBe(1);
		expect(houseOf(129.9, cusps)).toBe(1);
		expect(houseOf(130, cusps)).toBe(2);
	});
	it('wraps around 360', () => {
		expect(houseOf(5, cusps)).toBe(9);
		expect(houseOf(99, cusps)).toBe(12);
	});
});
