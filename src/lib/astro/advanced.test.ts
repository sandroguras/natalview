import { beforeAll, describe, expect, it } from 'vitest';
import { pairFixture, type PairFixture } from './__fixtures__/pair';
import { cleanSettings, parseAdvanced } from './advanced';
import { findAspects, orbLimit, separation, SYNASTRY_ORBS, WHEEL_ASPECT_BODIES } from './aspects';
import { buildChart } from './chart';
import { bodyPosition, initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';
import { findCrossAspects } from './synastry';
import { transitSpans } from './transits';
import {
	ALL_BODIES,
	ASTEROIDS,
	DEFAULT_SETTINGS,
	ROW_ORDER,
	type AdvancedSettings,
	type AsteroidId,
	type BodyId,
	type Chart,
	type Point
} from './types';

const NONE: AdvancedSettings = { disabled: [], orbs: {}, asteroids: [] };
const adv = (over: Partial<AdvancedSettings>): AdvancedSettings => ({ ...NONE, ...over });
const p = (id: BodyId, lon: number): Point => ({
	id,
	lon,
	speed: 0,
	retrograde: false,
	sign: Math.floor(lon / 30),
	house: null
});

let f: PairFixture;
beforeAll(async () => {
	await initEphemeris();
	f = await pairFixture();
});
/** The same chart cast again with advanced settings. */
const recast = (c: Chart, advanced: AdvancedSettings) =>
	buildChart({ ...c.input, settings: { ...c.input.settings, advanced } });

describe('parseAdvanced', () => {
	it('keeps valid overrides and puts them in a fixed order', () => {
		const parsed = parseAdvanced({
			disabled: ['trine', 'sextile'],
			orbs: { opposition: 15, square: 7.5, conjunction: 0 },
			asteroids: ['vesta', 'ceres']
		});
		expect(parsed).toEqual({
			disabled: ['sextile', 'trine'],
			orbs: { conjunction: 0, square: 7.5, opposition: 15 },
			asteroids: ['ceres', 'vesta']
		});
		expect(Object.keys(parsed!.orbs)).toEqual(['conjunction', 'square', 'opposition']);
	});

	it('is undefined when nothing differs from the standard chart', () => {
		expect(parseAdvanced(undefined)).toBeUndefined();
		expect(parseAdvanced(NONE)).toBeUndefined();
		expect(parseAdvanced(adv({ orbs: { trine: undefined } }))).toBeUndefined();
	});

	it.each<[string, unknown]>([
		['null', null],
		['an array', []],
		['a missing field', { disabled: ['trine'], orbs: {} }],
		['an extra field', { ...NONE, disabled: ['trine'], note: 'x' }],
		['an unknown aspect', { ...NONE, disabled: ['quincunx'] }],
		['an aspect given twice', { ...NONE, disabled: ['trine', 'trine'] }],
		['an unknown asteroid', { ...NONE, asteroids: ['eris'] }],
		['orbs as an array', { ...NONE, disabled: ['trine'], orbs: [] }],
		['an orb for an unknown aspect', { ...NONE, orbs: { quincunx: 2 } }],
		['a negative orb', { ...NONE, orbs: { trine: -0.5 } }],
		['an orb over 15°', { ...NONE, orbs: { trine: 15.5 } }],
		['an orb between the steps', { ...NONE, orbs: { trine: 1.25 } }],
		['an orb as text', { ...NONE, orbs: { trine: '5' } }],
		['a null orb', { ...NONE, orbs: { trine: null } }],
		['NaN', { ...NONE, orbs: { trine: NaN } }]
	])('refuses %s', (_name, value) => expect(parseAdvanced(value)).toBeUndefined());

	it('cleanSettings drops advanced settings that change nothing', () => {
		expect(cleanSettings({ ...DEFAULT_SETTINGS, advanced: NONE })).not.toHaveProperty('advanced');
		const advanced = adv({ asteroids: ['juno'] });
		expect(cleanSettings({ ...DEFAULT_SETTINGS, advanced })).toEqual({ ...DEFAULT_SETTINGS, advanced });
	});
});

describe('aspects with advanced settings', () => {
	it('uses one orb for every pair, points and luminaries included', () => {
		const advanced = adv({ orbs: { square: 8 } });
		expect(findAspects([p('sun', 0), p('node', 98)])).toEqual([]);
		expect(findAspects([p('sun', 0), p('node', 98)], advanced)).toMatchObject([{ type: 'square', orb: 8 }]);
		expect(orbLimit('sun', 'mars', 'square', SYNASTRY_ORBS, advanced)).toBe(8);
	});
	it('narrows as well as widens, and leaves the other aspects on the standard orbs', () => {
		const advanced = adv({ orbs: { trine: 1 } });
		expect(findAspects([p('sun', 0), p('moon', 122)], advanced)).toEqual([]);
		expect(findAspects([p('sun', 0), p('moon', 98)], advanced)).toHaveLength(1);
	});
	it('takes only exact contacts at 0°', () => {
		const advanced = adv({ orbs: { trine: 0 } });
		expect(findAspects([p('sun', 0), p('moon', 120)], advanced)).toHaveLength(1);
		expect(findAspects([p('sun', 0), p('moon', 120.01)], advanced)).toEqual([]);
	});
	it('leaves out a disabled aspect even when exact, whatever its orb', () => {
		const advanced = adv({ disabled: ['trine'], orbs: { trine: 15 } });
		expect(findAspects([p('sun', 0), p('moon', 120)], advanced)).toEqual([]);
	});
	it('gives the asteroids the orbs of points', () => {
		for (const id of ASTEROIDS) {
			expect(orbLimit('sun', id, 'conjunction')).toBe(5);
			expect(orbLimit('sun', id, 'conjunction', SYNASTRY_ORBS)).toBe(3);
			expect(WHEEL_ASPECT_BODIES).toContain(id);
		}
	});
});

describe('asteroids from Swiss Ephemeris', () => {
	// Published opposition dates: the asteroid stands across from the Sun and moves backwards. Pallas is far off the
	// ecliptic, so its longitude may be a few degrees short of exactly opposite on the day.
	it.each<[AsteroidId, number, number, number]>([
		['ceres', 2023, 3, 21],
		['pallas', 2019, 4, 10],
		['juno', 2018, 11, 17],
		['vesta', 2018, 6, 19]
	])('%s is opposite the Sun at its opposition of %i-%i-%i', (id, y, m, d) => {
		const jd = julianDayUT(y, m, d, 12);
		const at = bodyPosition(jd, id, 'tropical');
		expect(separation(at.lon, bodyPosition(jd, 'sun', 'tropical').lon)).toBeGreaterThan(165);
		expect(at.speed).toBeLessThan(0);
	});

	it('come after Chiron in a chart, with houses, in the chart’s own zodiac', () => {
		const c = recast(f.pairA, adv({ asteroids: [...ASTEROIDS] }));
		expect(c.points.map((x) => x.id)).toEqual(ALL_BODIES);
		for (const id of ASTEROIDS) {
			const x = c.points.find((q) => q.id === id)!;
			expect(x.lon).toBe(bodyPosition(c.input.jdUT, id, 'tropical').lon);
			expect(x.house).toBeGreaterThanOrEqual(1);
		}
		const settings = { ...c.input.settings, zodiac: 'sidereal-lahiri' as const };
		const sidereal = buildChart({ ...c.input, settings });
		expect(sidereal.points.find((q) => q.id === 'ceres')!.lon).toBe(
			bodyPosition(c.input.jdUT, 'ceres', 'sidereal-lahiri').lon
		);
	});

	it('adds only the chosen ones, also without a birth time', () => {
		const c = recast(f.pairBNoTime, adv({ asteroids: ['juno'] }));
		expect(c.points.filter((x) => (ASTEROIDS as readonly string[]).includes(x.id))).toMatchObject([
			{ id: 'juno', house: null }
		]);
	});
});

describe('charts with advanced settings', () => {
	it('leaves a standard chart as it was, and every standard contact in a chart with asteroids', () => {
		expect(f.pairA.points.map((x) => x.id)).toEqual(ROW_ORDER);
		const c = recast(f.pairA, adv({ asteroids: [...ASTEROIDS] }));
		const isStandard = (id: BodyId) => ROW_ORDER.includes(id);
		expect(c.points.filter((x) => isStandard(x.id))).toEqual(f.pairA.points);
		expect(c.aspects.filter((x) => isStandard(x.a) && isStandard(x.b))).toEqual(f.pairA.aspects);
		expect(c.aspects.length).toBeGreaterThan(f.pairA.aspects.length);
	});

	it('applies disabled aspects, orbs and asteroids between two charts', () => {
		const advanced = adv({ disabled: ['sextile'], orbs: { trine: 10 }, asteroids: [...ASTEROIDS] });
		const [a, b] = [recast(f.pairA, advanced), recast(f.pairB, advanced)];
		const cross = findCrossAspects(a, b);
		expect(cross.some((x) => x.type === 'sextile')).toBe(false);
		expect(cross.some((x) => (ASTEROIDS as readonly BodyId[]).includes(x.a))).toBe(true);
		expect(cross.some((x) => (ASTEROIDS as readonly BodyId[]).includes(x.b))).toBe(true);
		const trines = cross.filter((x) => x.type === 'trine');
		expect(Math.max(...trines.map((x) => x.orb))).toBeGreaterThan(5);
		expect(Math.max(...trines.map((x) => x.orb))).toBeLessThanOrEqual(10);
		const squares = (list: typeof cross) =>
			list.filter((x) => x.type === 'square' && ROW_ORDER.includes(x.a) && ROW_ORDER.includes(x.b));
		expect(squares(cross)).toEqual(squares(findCrossAspects(f.pairA, f.pairB)));
	});

	it('does not change transits', () => {
		const c = recast(f.pairA, adv({ disabled: ['square'], orbs: { trine: 15 }, asteroids: ['ceres'] }));
		const from = julianDayUT(2026, 1, 1, 0);
		expect(transitSpans(c, from, from + 365)).toEqual(transitSpans(f.pairA, from, from + 365));
	});
});
