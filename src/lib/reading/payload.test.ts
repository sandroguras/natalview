import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { findCrossAspects } from '$lib/astro/synastry';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import { pairFixture } from '$lib/astro/__fixtures__/pair';
import { FIX_DATE, FIX_META } from '$lib/i18n/__fixtures__/inputs';
import { chartPayload, pairRequest, singleRequest } from './payload';
import { READING_TOPICS } from './types';

let known: Chart;
let unknown: Chart;

beforeAll(async () => {
	await initEphemeris();
	const at = { jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, settings: DEFAULT_SETTINGS };
	known = buildChart({ ...at, timeKnown: true });
	unknown = buildChart({ ...at, timeKnown: false });
});

describe('the reading request', () => {
	it('sends the chart, never the birth data', () => {
		const req = singleRequest(known, 'love', 'ru');
		const json = JSON.stringify(req);
		for (const banned of ['jdUT', 'lat', '"lon":-9.1333', 'Lisbon', '1992', 'speed']) expect(json).not.toContain(banned);
		expect(req).toMatchObject({ mode: 'single', topic: 'love', locale: 'ru' });
	});

	it('keeps positions at full precision', () => {
		const p = chartPayload(known);
		expect(p.points.map((x) => x.lon)).toEqual(known.points.map((x) => x.lon));
		expect(p.cusps).toEqual(known.cusps);
		expect(p.aspects).toEqual(known.aspects);
		expect(p.houseSystemUsed).toBe(known.houseSystemUsed);
		expect(p.settings).toEqual(known.input.settings);
		expect(p.timeKnown).toBe(true);
	});

	it('marks an unknown birth time', () => expect(chartPayload(unknown).timeKnown).toBe(false));

	it('builds a pair request with the cross-aspects', async () => {
		const { pairA, pairB } = await pairFixture();
		const cross = findCrossAspects(pairA, pairB);
		const req = pairRequest(pairA, pairB, cross, 'friendship', 'de');
		expect(req).toMatchObject({ mode: 'pair', topic: 'friendship', locale: 'de', cross });
		expect(JSON.stringify(req)).not.toMatch(/Kyiv|1979|jdUT/);
	});

	it('offers three topics, not the year ahead', () => expect(READING_TOPICS).toEqual(['personality', 'love', 'work']));
});
