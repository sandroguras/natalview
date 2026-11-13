import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { findCrossAspects, type CrossAspect } from '$lib/astro/synastry';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import { pairFixture, type PairFixture } from '$lib/astro/__fixtures__/pair';
import { FIX_DATE, FIX_META } from '$lib/i18n/__fixtures__/inputs';
import { buildVedicChart } from '$lib/vedic/chart';
import { currentPeriod } from '$lib/vedic/dasha';
import { jdNow } from '$lib/vedic/dashaView';
import { GRAHA_ORDER, type VedicChart } from '$lib/vedic/types';
import { resolveBasis, type BasisContext } from './basis';
import type { BasisRef } from './types';

let known: Chart;
let unknown: Chart;
let pair: PairFixture;
let cross: CrossAspect[];
let vedic: VedicChart;
let vedicUnknown: VedicChart;

beforeAll(async () => {
	await initEphemeris();
	const at = { jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, settings: DEFAULT_SETTINGS };
	known = buildChart({ ...at, timeKnown: true });
	unknown = buildChart({ ...at, timeKnown: false });
	pair = await pairFixture();
	cross = findCrossAspects(pair.pairA, pair.pairB);
	// Invented moments and a made-up place.
	vedic = buildVedicChart({ jdUT: julianDayUT(1992, 6, 3, 14.5), lat: 38.72, lon: -9.13, node: 'mean', day: null });
	const start = julianDayUT(2001, 3, 1, 0);
	vedicUnknown = buildVedicChart({ jdUT: start + 0.5, lat: 38.72, lon: -9.13, node: 'mean', day: { startJd: start, endJd: start + 1 } });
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

describe('resolveBasis, Vedic chart', () => {
	const ctx = (chart: VedicChart): BasisContext => ({ mode: 'vedic', chart });
	const ref = (body: BasisRef['body'], aspect: BasisRef['aspect'] = 'none', other: BasisRef['other'] = 'none'): BasisRef => ({ body, owner: 'none', aspect, other });

	it('finds a graha placement', () => {
		expect(resolveBasis(ref('moon'), ctx(vedic))).toEqual({ kind: 'graha', point: vedic.grahas[1] });
		expect(resolveBasis(ref('ketu'), ctx(vedic))).toEqual({ kind: 'graha', point: vedic.grahas[8] });
	});

	it('finds the lagna, but not without a birth time', () => {
		expect(resolveBasis(ref('lagna'), ctx(vedic))).toEqual({ kind: 'graha', point: vedic.lagna });
		expect(resolveBasis(ref('lagna'), ctx(vedicUnknown))).toBeNull();
	});

	it('finds a sign aspect the chart has, in its own direction only', () => {
		const d = vedic.drishti[0];
		expect(resolveBasis(ref(d.from, 'drishti', d.to), ctx(vedic))).toEqual({ kind: 'drishti', from: d.from, to: d.to });
		const missing = GRAHA_ORDER.find((to) => to !== 'rahu' && !vedic.drishti.some((x) => x.from === 'rahu' && x.to === to))!;
		expect(resolveBasis(ref('rahu', 'drishti', missing), ctx(vedic))).toBeNull();
		expect(resolveBasis(ref('sun', 'drishti', 'none'), ctx(vedic))).toBeNull();
	});

	it('finds the current period by its two lords, and nothing else', () => {
		const now = currentPeriod(vedic.dasha!, jdNow())!;
		expect(resolveBasis(ref(now.maha.lord, 'period', now.antar.lord), ctx(vedic))).toEqual({ kind: 'period', maha: now.maha.lord, antar: now.antar.lord });
		const wrong = (['sun', 'moon'] as const).find((g) => g !== now.antar.lord)!;
		expect(resolveBasis(ref(now.maha.lord, 'period', wrong), ctx(vedic))).toBeNull();
		expect(resolveBasis(ref(now.maha.lord, 'period', now.antar.lord), ctx(vedicUnknown))).toBeNull();
	});

	it('drops what a Vedic chart does not have', () => {
		for (const body of ['uranus', 'neptune', 'pluto', 'asc', 'mc', 'chiron'] as const) expect(resolveBasis(ref(body), ctx(vedic)), body).toBeNull();
		expect(resolveBasis(ref('sun', 'square', 'moon'), ctx(vedic))).toBeNull();
	});
});

describe('sky basis', () => {
	const skyCtx = (): BasisContext => ({
		mode: 'sky',
		chart: known,
		sky: {
			daysFromToday: 0,
			transits: [{ id: 'uranus', lon: 64.19, retrograde: true, house: 12 }],
			contacts: [{ transit: 'uranus', natal: 'asc', type: 'conjunction', orb: 1.17, applying: false, monthsSinceStart: 4, monthsToExact: 6, monthsToEnd: 16 }],
			coming: []
		}
	});

	it('finds a transit in the request that was sent', () => {
		const ref: BasisRef = { body: 'uranus', owner: 'sky', aspect: 'conjunction', other: 'asc' };
		expect(resolveBasis(ref, skyCtx())).toEqual({ kind: 'transit', transit: 'uranus', type: 'conjunction', natal: 'asc', orb: 1.17 });
		expect(resolveBasis({ ...ref, other: 'sun' }, skyCtx())).toBeNull();
	});

	it('finds a planet of the day and a natal placement', () => {
		expect(resolveBasis({ body: 'uranus', owner: 'sky', aspect: 'none', other: 'none' }, skyCtx())).toEqual({
			kind: 'skyPlacement', id: 'uranus', lon: 64.19, house: 12, retrograde: true
		});
		expect(resolveBasis({ body: 'mars', owner: 'sky', aspect: 'none', other: 'none' }, skyCtx())).toBeNull();
		expect(resolveBasis({ body: 'sun', owner: 'none', aspect: 'none', other: 'none' }, skyCtx())).toMatchObject({ kind: 'placement', owner: null });
	});
});
