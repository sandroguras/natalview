import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type AdvancedSettings, type AspectType, type BodyId, type Chart } from '$lib/astro/types';
import { timingContacts } from './timingContacts';

type Lons = [BodyId, number][];

const adv = (over: Partial<AdvancedSettings>): AdvancedSettings => ({ disabled: [], orbs: {}, asteroids: [], ...over });

/** A synthetic chart: only the longitudes, the settings and whether the time is known matter here. */
function chartOf(
	lons: Lons,
	{ advanced, timeKnown = true }: { advanced?: AdvancedSettings; timeKnown?: boolean } = {}
): Chart {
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

describe('timingContacts', () => {
	it.each<[AspectType, number]>([
		['conjunction', 0],
		['sextile', 60],
		['square', 90],
		['trine', 120],
		['opposition', 180]
	])('finds an exact %s with a zero orb on both sides of the circle', (type, angle) => {
		const natal = chartOf([['venus', 0]]);
		const expected = [{ moving: 'mars', natal: 'venus', type, orb: 0 }];
		expect(timingContacts(natal, chartOf([['mars', angle]]))).toEqual(expected);
		expect(timingContacts(natal, chartOf([['mars', (360 - angle) % 360]]))).toEqual(expected);
	});

	it('measures across 0° Aries', () => {
		expect(timingContacts(chartOf([['sun', 0.25]]), chartOf([['mars', 359.75]]))).toEqual([
			{ moving: 'mars', natal: 'sun', type: 'conjunction', orb: 0.5 }
		]);
		expect(timingContacts(chartOf([['sun', 30]]), chartOf([['mars', 299.5]]))).toEqual([
			{ moving: 'mars', natal: 'sun', type: 'square', orb: 0.5 }
		]);
	});

	it('includes 1° for planets, luminaries and angles, and nothing wider', () => {
		const natal = chartOf([
			['sun', 10],
			['saturn', 40],
			['asc', 85]
		]);
		const at = (lon: number) => timingContacts(natal, chartOf([['mars', lon]]));
		for (const [id, lon] of [
			['sun', 10],
			['saturn', 40],
			['asc', 85]
		] as const) {
			for (const side of [-1, 1]) {
				expect(at(lon + side)).toEqual([{ moving: 'mars', natal: id, type: 'conjunction', orb: 1 }]);
				expect(at(lon + side * 1.25)).toEqual([]);
			}
		}
	});

	it('sorts closest first and keeps chart order for ties, whatever the order of the points', () => {
		const natal = chartOf([
			['mc', 100.5],
			['moon', 100.5],
			['sun', 100.5]
		]);
		const moving = chartOf([
			['pluto', 100.25],
			['mars', 101],
			['sun', 100]
		]);
		expect(timingContacts(natal, moving).map((c) => [c.moving, c.natal, c.orb])).toEqual([
			['pluto', 'sun', 0.25],
			['pluto', 'moon', 0.25],
			['pluto', 'mc', 0.25],
			['sun', 'sun', 0.5],
			['sun', 'moon', 0.5],
			['sun', 'mc', 0.5],
			['mars', 'sun', 0.5],
			['mars', 'moon', 0.5],
			['mars', 'mc', 0.5]
		]);
	});

	it('includes returns and contacts between the outer planets', () => {
		const natal = chartOf([
			['sun', 10],
			['uranus', 200]
		]);
		const moving = chartOf([
			['sun', 10.5],
			['pluto', 290.25]
		]);
		expect(timingContacts(natal, moving)).toEqual([
			{ moving: 'pluto', natal: 'uranus', type: 'square', orb: 0.25 },
			{ moving: 'sun', natal: 'sun', type: 'conjunction', orb: 0.5 }
		]);
	});

	it('compares moving planets with natal planets and angles only', () => {
		const natal = chartOf([
			['node', 10],
			['ceres', 10],
			['vertex', 10],
			['asc', 10]
		]);
		const moving = chartOf([
			['asc', 10],
			['node', 10],
			['ceres', 10],
			['mars', 10]
		]);
		expect(timingContacts(natal, moving)).toEqual([{ moving: 'mars', natal: 'asc', type: 'conjunction', orb: 0 }]);
	});

	it('leaves out the natal angles without a birth time, but keeps the Moon', () => {
		const lons: Lons = [
			['moon', 10],
			['asc', 10],
			['mc', 10]
		];
		const moving = chartOf([['mars', 10]]);
		const targets = (timeKnown: boolean) =>
			timingContacts(chartOf(lons, { timeKnown }), moving).map((c) => c.natal);
		expect(targets(true)).toEqual(['moon', 'asc', 'mc']);
		expect(targets(false)).toEqual(['moon']);
	});

	it.each<[string, Partial<AdvancedSettings>, number, number | null]>([
		['a wider orb, up to its limit', { orbs: { trine: 3 } }, 123, 3],
		['nothing past a wider orb', { orbs: { trine: 3 } }, 123.25, null],
		['a narrower orb', { orbs: { trine: 0.5 } }, 120.75, null],
		['exact aspects with a zero orb', { orbs: { trine: 0 } }, 120, 0],
		['only exact aspects with a zero orb', { orbs: { trine: 0 } }, 120.25, null],
		['1° when another aspect has its own orb', { orbs: { square: 5 } }, 121.25, null],
		['no disabled aspect, even exact and with its own orb', { disabled: ['trine'], orbs: { trine: 15 } }, 120, null]
	])('respects the natal settings: %s', (_, over, lon, orb) => {
		const natal = chartOf([['sun', 0]], { advanced: adv(over) });
		expect(timingContacts(natal, chartOf([['mars', lon]]))).toEqual(
			orb === null ? [] : [{ moving: 'mars', natal: 'sun', type: 'trine', orb }]
		);
	});

	it('ignores the advanced settings and unknown time of the moving chart', () => {
		const advanced = adv({ disabled: ['trine'], orbs: { square: 10 } });
		const moving = chartOf(
			[
				['mars', 120],
				['venus', 95]
			],
			{ advanced, timeKnown: false }
		);
		const natal = chartOf([['asc', 0]]);
		expect(timingContacts(natal, moving)).toEqual([{ moving: 'mars', natal: 'asc', type: 'trine', orb: 0 }]);
	});
});
