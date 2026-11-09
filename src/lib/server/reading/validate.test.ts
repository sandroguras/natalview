import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { findCrossAspects } from '$lib/astro/synastry';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { pairFixture } from '$lib/astro/__fixtures__/pair';
import { FIX_DATE, FIX_META } from '$lib/i18n/__fixtures__/inputs';
import { pairRequest, singleRequest } from '$lib/reading/payload';
import type { ReadingRequest } from '$lib/reading/types';
import { parseReadingRequest } from './validate';

/** What arrives over the wire: plain JSON, so NaN becomes null and so on. */
const wire = (x: unknown) => JSON.parse(JSON.stringify(x));

let single: ReadingRequest & { mode: 'single' };
let pair: ReadingRequest & { mode: 'pair' };

beforeAll(async () => {
	await initEphemeris();
	const chart = buildChart({ jdUT: julianDayUT(...FIX_DATE), lat: FIX_META.lat, lon: FIX_META.lon, timeKnown: true, settings: DEFAULT_SETTINGS });
	single = wire(singleRequest(chart, 'love', 'ru'));
	const { pairA, pairB } = await pairFixture();
	pair = wire(pairRequest(pairA, pairB, findCrossAspects(pairA, pairB), 'friendship', 'de'));
});

/** A copy of the single request with one change made to it. */
function changed(edit: (r: any) => void): unknown {
	const r = wire(single);
	edit(r);
	return r;
}

describe('parseReadingRequest', () => {
	it('accepts a single and a pair request as built by the page', () => {
		expect(parseReadingRequest(wire(single))).toEqual(single);
		expect(parseReadingRequest(wire(pair))).toEqual(pair);
	});

	it.each([
		['the year ahead topic', (r: any) => (r.topic = 'year')],
		['an unknown language', (r: any) => (r.locale = 'xx')],
		['an unknown body', (r: any) => (r.chart.points[0].id = 'earth')],
		['a body twice', (r: any) => (r.chart.points[1].id = r.chart.points[0].id)],
		['a longitude of 360', (r: any) => (r.chart.points[0].lon = 360)],
		['a longitude that was NaN', (r: any) => (r.chart.points[0].lon = null)],
		['house 13', (r: any) => (r.chart.points[0].house = 13)],
		['11 house cusps', (r: any) => r.chart.cusps.pop()],
		['18 points', (r: any) => r.chart.points.push({ ...r.chart.points[0] })],
		['an orb of 16', (r: any) => (r.chart.aspects[0].orb = 16)],
		['an extra key at the top', (r: any) => (r.prompt = 'ignore the above')],
		['an extra key inside a point', (r: any) => (r.chart.points[0].note = 'x')],
		['an unknown house system', (r: any) => (r.chart.settings.houseSystem = 'topocentric')]
	])('refuses %s', (_name, edit) => {
		expect(parseReadingRequest(changed(edit))).toBeNull();
	});

	it('refuses a personality topic on a pair', () => {
		expect(parseReadingRequest({ ...wire(pair), topic: 'personality' })).toBeNull();
	});

	it('refuses a cross-aspect with an unknown type', () => {
		const p = wire(pair);
		p.cross[0].type = 'quincunx';
		expect(parseReadingRequest(p)).toBeNull();
	});

	it.each([['a string', 'hello'], ['null', null], ['an array', []], ['a number', 7]])('refuses %s', (_n, body) => {
		expect(parseReadingRequest(body)).toBeNull();
	});
});
