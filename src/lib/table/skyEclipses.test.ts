import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import type * as Ephemeris from '$lib/astro/ephemeris';
import { bodyPosition, initEphemeris, type EclipseKind } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS, type AdvancedSettings, type BodyId, type Chart } from '$lib/astro/types';
import { skyEclipses } from './skyEclipses';

interface FakeEclipse {
	jd: number;
	body: 'sun' | 'moon';
	kind: EclipseKind;
	lon: number;
}

/** Replaces the sky with invented eclipses when set. */
const sky = vi.hoisted(() => ({ fake: null as FakeEclipse[] | null }));

vi.mock('$lib/astro/ephemeris', async (importOriginal) => {
	const original = await importOriginal<typeof Ephemeris>();
	return {
		...original,
		nextEclipse: (...args: Parameters<typeof original.nextEclipse>) => {
			if (!sky.fake) return original.nextEclipse(...args);
			const [start, body] = args;
			// Like the library, passes over an eclipse at the very start.
			const found = sky.fake.find((e) => e.body === body && e.jd > start + 0.0001);
			return found ? { jd: found.jd, kind: found.kind } : { jd: start + 1000, kind: 'partial' };
		},
		bodyPosition: (...args: Parameters<typeof original.bodyPosition>) => {
			if (!sky.fake) return original.bodyPosition(...args);
			const found = sky.fake.find((e) => e.jd === args[0] && e.body === args[1]);
			if (!found) throw new Error('Asked away from an eclipse');
			return { lon: found.lon, speed: 1 };
		}
	};
});

beforeAll(async () => {
	await initEphemeris();
});
beforeEach(() => {
	sky.fake = null;
});

const FROM = 2461000.25;
const NATAL = 100;

/** A synthetic chart: only the longitudes, the settings and whether the time is known matter here. */
function chartOf(
	lons: [BodyId, number][],
	{ advanced = {}, timeKnown = true }: { advanced?: Partial<AdvancedSettings>; timeKnown?: boolean } = {}
): Chart {
	const settings = { ...DEFAULT_SETTINGS, advanced: { disabled: [], orbs: {}, asteroids: [], ...advanced } };
	return {
		input: { jdUT: 2451545, lat: 0, lon: 0, timeKnown, settings },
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
const solarAt = (jd: number, lon = NATAL): FakeEclipse => ({ jd, body: 'sun', kind: 'total', lon });

describe('the interval', () => {
	it('includes its start and leaves out its end', () => {
		sky.fake = [solarAt(FROM)];
		const moments = (from: number, until: number) => skyEclipses(sunChart(), from, until).map((e) => e.jd);
		expect(moments(FROM, FROM + 5)).toEqual([FROM]);
		expect(moments(FROM - 5, FROM)).toEqual([]);
		expect(moments(FROM + 0.5, FROM + 5)).toEqual([]);
		expect(moments(FROM, FROM)).toEqual([]);
	});

	it('merges solar and lunar eclipses in order of time', () => {
		sky.fake = [
			solarAt(FROM + 20),
			{ jd: FROM + 5, body: 'moon', kind: 'penumbral', lon: 10 },
			{ jd: FROM + 34, body: 'moon', kind: 'partial', lon: 40 },
			solarAt(FROM + 50)
		];
		expect(skyEclipses(sunChart(), FROM, FROM + 400).map((e) => [e.jd, e.moving, e.kind])).toEqual([
			[FROM + 5, 'moon', 'penumbral'],
			[FROM + 20, 'sun', 'total'],
			[FROM + 34, 'moon', 'partial'],
			[FROM + 50, 'sun', 'total']
		]);
	});

	it('is refused when invalid', () => {
		const chart = sunChart();
		for (const bad of [NaN, Infinity]) {
			expect(() => skyEclipses(chart, bad, FROM)).toThrow(TypeError);
			expect(() => skyEclipses(chart, FROM, bad)).toThrow(TypeError);
		}
		expect(() => skyEclipses(chart, FROM, FROM - 1)).toThrow(RangeError);
		expect(() => skyEclipses(chart, FROM, FROM + 400.5)).toThrow(RangeError);
	});
});

describe('contacts', () => {
	const contacts = (chart: Chart, lon: number) => {
		sky.fake = [solarAt(FROM + 5, lon)];
		return skyEclipses(chart, FROM, FROM + 10)[0].contacts;
	};

	it('are within one degree, closest first, and only name the natal side', () => {
		const chart = chartOf([
			['sun', NATAL + 0.75],
			['venus', NATAL + 90.25],
			['mars', NATAL + 1.25],
			['pluto', NATAL + 180]
		]);
		expect(contacts(chart, NATAL)).toEqual([
			{ natal: 'pluto', type: 'opposition', orb: 0 },
			{ natal: 'venus', type: 'square', orb: 0.25 },
			{ natal: 'sun', type: 'conjunction', orb: 0.75 }
		]);
	});

	it('follow the orbs and disabled aspects of the chart', () => {
		const lons: [BodyId, number][] = [['sun', NATAL + 2]];
		expect(contacts(chartOf(lons), NATAL)).toEqual([]);
		expect(contacts(chartOf(lons, { advanced: { orbs: { conjunction: 3 } } }), NATAL)).toHaveLength(1);
		expect(contacts(chartOf(lons, { advanced: { disabled: ['conjunction'] } }), NATAL + 2)).toEqual([]);
	});

	it('leave out the natal Moon and the angles without a birth time, and other points always', () => {
		const lons = (['sun', 'moon', 'pluto', 'node', 'chiron', 'asc', 'mc'] as const).map((id): [BodyId, number] => [
			id,
			NATAL
		]);
		const natals = (timeKnown: boolean) => contacts(chartOf(lons, { timeKnown }), NATAL).map((c) => c.natal);
		expect(natals(true)).toEqual(['sun', 'moon', 'pluto', 'asc', 'mc']);
		expect(natals(false)).toEqual(['sun', 'pluto']);
	});
});

describe('the real sky', () => {
	const MINUTES = 1 / 1440;
	type Known = [moving: 'sun' | 'moon', kind: EclipseKind, jd: number];

	function expectKnown(from: number, until: number, known: Known[]): void {
		const found = skyEclipses(transitTestChart(), from, until);
		expect(found.map((e) => [e.moving, e.kind])).toEqual(known.map(([moving, kind]) => [moving, kind]));
		known.forEach(([, , jd], i) => expect(Math.abs(found[i].jd - jd)).toBeLessThan(5 * MINUTES));
	}

	it('gives every eclipse of 400 days, of each kind', () => {
		const from = julianDayUT(2023, 4, 1, 0);
		expectKnown(from, from + 400, [
			['sun', 'hybrid', julianDayUT(2023, 4, 20, 4 + 17 / 60)],
			['moon', 'penumbral', julianDayUT(2023, 5, 5, 17 + 23 / 60)],
			['sun', 'annular', julianDayUT(2023, 10, 14, 18)],
			['moon', 'partial', julianDayUT(2023, 10, 28, 20 + 14 / 60)],
			['moon', 'penumbral', julianDayUT(2024, 3, 25, 7 + 13 / 60)],
			['sun', 'total', julianDayUT(2024, 4, 8, 18 + 17 / 60)]
		]);
	});

	it('tells total lunar from partial solar eclipses', () => {
		expectKnown(julianDayUT(2025, 1, 1, 0), julianDayUT(2026, 1, 1, 0), [
			['moon', 'total', julianDayUT(2025, 3, 14, 6 + 59 / 60)],
			['sun', 'partial', julianDayUT(2025, 3, 29, 10 + 47 / 60)],
			['moon', 'total', julianDayUT(2025, 9, 7, 18 + 12 / 60)],
			['sun', 'partial', julianDayUT(2025, 9, 21, 19 + 42 / 60)]
		]);
	});

	it('puts the eclipsed body in the zodiac of the chart at the same moments', () => {
		const from = julianDayUT(2024, 1, 1, 0);
		const tropical = skyEclipses(transitTestChart(), from, from + 366);
		const sidereal = skyEclipses(transitTestChart(true, 'sidereal-lahiri'), from, from + 366);
		expect(tropical.length).toBeGreaterThan(0);
		expect(sidereal.map((e) => e.jd)).toEqual(tropical.map((e) => e.jd));
		tropical.forEach(({ jd, moving, lon }, i) => {
			expect(lon).toBe(bodyPosition(jd, moving, 'tropical').lon);
			const ayanamsa = (lon - sidereal[i].lon + 360) % 360;
			expect(ayanamsa).toBeGreaterThan(24);
			expect(ayanamsa).toBeLessThan(24.5);
		});
	});

	it('includes a real eclipse at the very start, and not at the end', () => {
		const chart = transitTestChart();
		const from = julianDayUT(2024, 4, 1, 0);
		const [{ jd }] = skyEclipses(chart, from, from + 14);
		const again = skyEclipses(chart, jd, jd + 5);
		expect(again).toHaveLength(1);
		expect(Math.abs(again[0].jd - jd)).toBeLessThan(1 / 86400);
		expect(skyEclipses(chart, from, jd - 1 / 86400)).toEqual([]);
	});

	it('works up to both ends of the ephemeris and gives nothing beyond them', () => {
		const chart = transitTestChart();
		// Any calendar year has at least two solar and two lunar eclipses.
		for (const [from, until] of [
			[SKY_FROM - 10, SKY_FROM + 390],
			[SKY_UNTIL - 390, SKY_UNTIL + 10]
		]) {
			const found = skyEclipses(chart, from, until);
			expect(found.length).toBeGreaterThanOrEqual(4);
			expect(found.every((e) => e.jd >= SKY_FROM && e.jd < SKY_UNTIL && Number.isFinite(e.lon))).toBe(true);
		}
		expect(() => skyEclipses(chart, SKY_UNTIL - 5, SKY_UNTIL + 5)).not.toThrow();
		expect(skyEclipses(chart, SKY_UNTIL, SKY_UNTIL + 5)).toEqual([]);
		expect(skyEclipses(chart, SKY_FROM - 5, SKY_FROM)).toEqual([]);
	});
});
