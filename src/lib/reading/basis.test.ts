import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { findCrossAspects, type CrossAspect } from '$lib/astro/synastry';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import { pairFixture, type PairFixture } from '$lib/astro/__fixtures__/pair';
import { FIX_DATE, FIX_META } from '$lib/i18n/__fixtures__/inputs';
import { resolveBasis } from './basis';

let known: Chart;
let unknown: Chart;
let pair: PairFixture;
let cross: CrossAspect[];

beforeAll(async () => {
	await initEphemeris();
	const at = { jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, settings: DEFAULT_SETTINGS };
	known = buildChart({ ...at, timeKnown: true });
	unknown = buildChart({ ...at, timeKnown: false });
	pair = await pairFixture();
	cross = findCrossAspects(pair.pairA, pair.pairB);
});

describe('resolveBasis, single chart', () => {
	it('finds a placement in the chart', () => {
		const sun = known.points.find((p) => p.id === 'sun')!;
		expect(resolveBasis({ body: 'sun', owner: 'none', aspect: 'none', other: 'none' }, { mode: 'single', chart: known })).toEqual({ kind: 'placement', owner: null, point: sun });
	});

	it('drops the Ascendant when the birth time is unknown', () => {
		expect(resolveBasis({ body: 'asc', owner: 'none', aspect: 'none', other: 'none' }, { mode: 'single', chart: unknown })).toBeNull();
	});

	it('finds an aspect in either order, with the chart’s own orb', () => {
		const a = known.aspects[0];
		const want = { kind: 'aspect', a: a.a, b: a.b, type: a.type, orb: a.orb, aOwner: null, bOwner: null };
		expect(resolveBasis({ body: a.a, owner: 'none', aspect: a.type, other: a.b }, { mode: 'single', chart: known })).toEqual(want);
		expect(resolveBasis({ body: a.b, owner: 'none', aspect: a.type, other: a.a }, { mode: 'single', chart: known })).toEqual(want);
	});

	it('drops an aspect the chart does not have', () => {
		const a = known.aspects[0];
		const other = (['conjunction', 'sextile', 'square', 'trine', 'opposition'] as const).find((t) => t !== a.type && !known.aspects.some((x) => x.type === t && ((x.a === a.a && x.b === a.b) || (x.a === a.b && x.b === a.a))))!;
		expect(resolveBasis({ body: a.a, owner: 'none', aspect: other, other: a.b }, { mode: 'single', chart: known })).toBeNull();
	});

	it('drops an aspect whose other body is missing', () => {
		expect(resolveBasis({ body: 'sun', owner: 'none', aspect: 'square', other: 'none' }, { mode: 'single', chart: known })).toBeNull();
	});
});

describe('resolveBasis, pair', () => {
	it('finds a cross-aspect, A’s body first', () => {
		const x = cross[0];
		const ctx = { mode: 'pair' as const, a: pair.pairA, b: pair.pairB, cross };
		expect(resolveBasis({ body: x.a, owner: 'none', aspect: x.type, other: x.b }, ctx)).toEqual({ kind: 'aspect', a: x.a, b: x.b, type: x.type, orb: x.orb, aOwner: 'A', bOwner: 'B' });
	});

	it('finds a placement in its owner’s chart', () => {
		const ctx = { mode: 'pair' as const, a: pair.pairA, b: pair.pairB, cross };
		const moonB = pair.pairB.points.find((p) => p.id === 'moon')!;
		expect(resolveBasis({ body: 'moon', owner: 'B', aspect: 'none', other: 'none' }, ctx)).toEqual({ kind: 'placement', owner: 'B', point: moonB });
	});

	it('drops a pair placement with no owner', () => {
		const ctx = { mode: 'pair' as const, a: pair.pairA, b: pair.pairB, cross };
		expect(resolveBasis({ body: 'moon', owner: 'none', aspect: 'none', other: 'none' }, ctx)).toBeNull();
	});
});
