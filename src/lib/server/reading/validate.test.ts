import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { bodyPosition, initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { findCrossAspects } from '$lib/astro/synastry';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { pairFixture } from '$lib/astro/__fixtures__/pair';
import { FIX_DATE, FIX_META } from '$lib/i18n/__fixtures__/inputs';
import { pairRequest, singleRequest } from '$lib/reading/payload';
import type { ReadingRequest } from '$lib/reading/types';
import { buildVedicChart } from '$lib/vedic/chart';
import { DASHA_YEAR_DAYS } from '$lib/vedic/dasha';
import { nakshatraOf } from '$lib/vedic/nakshatra';
import { vedicRequest } from '$lib/vedic/vedicPayload';
import { parseReadingRequest } from './validate';
import { knownTime, unknownTime } from './vedicFixture';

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

	it('accepts a pair request that asks for the people to be marked, and only with marks: true', () => {
		expect(parseReadingRequest(wire({ ...pair, marks: true }))).toEqual({ ...pair, marks: true });
		expect(parseReadingRequest(wire({ ...pair, marks: false }))).toBeNull();
		expect(parseReadingRequest(wire({ ...pair, marks: 'yes' }))).toBeNull();
	});
	it('accepts a single request for a saved person, and only with marks: true', () => {
		expect(parseReadingRequest(wire({ ...single, marks: true }))).toEqual({ ...single, marks: true });
		expect(parseReadingRequest(wire({ ...single, marks: false }))).toBeNull();
		expect(parseReadingRequest(wire({ ...single, marks: 1 }))).toBeNull();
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

describe('parseReadingRequest, Vedic', () => {
	/** A copy of the known-time Vedic request with one change made to it. */
	function vedic(edit: (r: any) => void): unknown {
		const r = wire(knownTime('work', 'ru'));
		edit(r);
		return r;
	}

	it('accepts a Vedic request as built by the page, with and without a birth time', () => {
		for (const req of [knownTime('work', 'ru'), unknownTime('moon'), unknownTime(null)]) expect(parseReadingRequest(wire(req))).toEqual(req);
	});

	it.each([
		['an extra key at the top', (r: any) => (r.note = 'x')],
		['an extra key in the chart', (r: any) => (r.chart.ayanamsa = 'raman')],
		['an extra key in a graha', (r: any) => (r.chart.grahas[0].name = 'Surya')],
		['an extra key in the period', (r: any) => (r.chart.dasha.until = '2030-01-01')],
		['eight grahas', (r: any) => r.chart.grahas.pop()],
		['ten grahas', (r: any) => r.chart.grahas.push({ ...r.chart.grahas[0] })],
		['grahas out of order', (r: any) => ([r.chart.grahas[0], r.chart.grahas[1]] = [r.chart.grahas[1], r.chart.grahas[0]])],
		['an outer planet', (r: any) => (r.chart.grahas[8].id = 'pluto')],
		['a sign that does not match the longitude', (r: any) => (r.chart.grahas[0].signs = [5])],
		['a nakshatra that does not match the longitude', (r: any) => (r.chart.grahas[0].nakshatras = [20])],
		['a sign of 12', (r: any) => (r.chart.grahas[0].signs = [0, 12])],
		['a longitude of 360', (r: any) => (r.chart.grahas[0].lon = 360)],
		['two signs with the time known', (r: any) => (r.chart.grahas[0].signs = [0, 1])],
		['two nakshatras with the time known', (r: any) => (r.chart.grahas[0].nakshatras = [1, 2])],
		['the time known with no lagna', (r: any) => (r.chart.lagna = null)],
		['the time known with houses from the Moon', (r: any) => (r.chart.houseBase = 'moon')],
		['a lagna of 400', (r: any) => (r.chart.lagna = 400)],
		['an unknown node', (r: any) => (r.chart.node = 'osculating')],
		['mahaYearsLeft 21', (r: any) => (r.chart.dasha.mahaYearsLeft = 21)],
		['mahaYearsLeft 2.5', (r: any) => (r.chart.dasha.mahaYearsLeft = 2.5)],
		['antarMonthsLeft 41', (r: any) => (r.chart.dasha.antarMonthsLeft = 41)],
		['a period lord that is not a graha', (r: any) => (r.chart.dasha.maha = 'uranus')],
		['a pair topic', (r: any) => (r.topic = 'friendship')],
		['the year ahead topic', (r: any) => (r.topic = 'year')],
		['an unknown language', (r: any) => (r.locale = 'xx')]
	])('refuses %s', (_name, edit) => {
		expect(parseReadingRequest(vedic(edit))).toBeNull();
	});

	it.each([
		['a period', (r: any) => (r.chart.dasha = { maha: 'ketu', antar: 'moon', mahaYearsLeft: 5, antarMonthsLeft: 3 })],
		['a lagna', (r: any) => (r.chart.lagna = 130)],
		['houses from the lagna', (r: any) => (r.chart.houseBase = 'lagna')],
		['a sign that does not match the longitude', (r: any) => (r.chart.grahas[3].signs = [1, 0])],
		['three signs', (r: any) => (r.chart.grahas[3].signs = [0, 1, 2])],
		['the same sign twice', (r: any) => (r.chart.grahas[3].signs = [0, 0])],
		['four nakshatras', (r: any) => (r.chart.grahas[1].nakshatras = [3, 4, 5, 6])]
	])('refuses an unknown birth time with %s', (_name, edit) => {
		const r = wire(unknownTime('moon'));
		edit(r);
		expect(parseReadingRequest(r)).toBeNull();
	});

	it('reads a longitude a hair below a sign border in the next sign, as the page does', () => {
		const lon = 30 - 1e-12;
		const at = (signs: number[]) => vedic((r: any) => Object.assign(r.chart.grahas[0], { lon, signs, nakshatras: [nakshatraOf(lon).index] }));
		expect(parseReadingRequest(at([1]))).not.toBeNull();
		expect(parseReadingRequest(at([0]))).toBeNull();
	});

	it('refuses houses from the Moon when the Moon\'s sign is uncertain', () => {
		const r = wire(unknownTime(null));
		r.chart.houseBase = 'moon';
		expect(parseReadingRequest(r)).toBeNull();
	});
});

describe('parseReadingRequest, Vedic requests built by the page', () => {
	// Invented moments and a made-up place: never anyone's birth data.
	const at = { lat: 38.72, lon: -9.13 };
	const moonSign = (jd: number) => Math.floor(bodyPosition(jd, 'moon', 'sidereal-lahiri').lon / 30);
	const unknownDay = (start: number) => buildVedicChart({ ...at, jdUT: start + 0.5, node: 'mean', day: { startJd: start, endJd: start + 1 } });

	it('accepts a known-time chart at any moment of its life, and before or after it', () => {
		for (const node of ['true', 'mean'] as const) {
			const c = buildVedicChart({ ...at, jdUT: julianDayUT(1992, 6, 3, 14.5), node, day: null });
			for (const years of [-1, 0, 0.5, 30, 119, 125]) {
				const req = wire(vedicRequest(c, 'personality', 'en', c.birthJd + years * DASHA_YEAR_DAYS));
				expect(parseReadingRequest(req), `${node} ${years}`).toEqual(req);
			}
		}
	});

	it('accepts an unknown-time chart whether the Moon stays in its sign or changes it', () => {
		const seen = new Set<string>();
		// Sixty invented days: the Moon both stays and changes sign, and planets cross nakshatra borders.
		for (let start = julianDayUT(2001, 3, 1, 0), i = 0; i < 60; i++, start++) {
			const c = unknownDay(start);
			seen.add(String(moonSign(start) !== moonSign(start + 1)));
			const req = wire(vedicRequest(c, 'love', 'ru', c.birthJd + 30 * DASHA_YEAR_DAYS));
			expect(parseReadingRequest(req), `day ${i}`).toEqual(req);
		}
		expect([...seen].sort()).toEqual(['false', 'true']);
	});

	it('accepts an unknown-time chart on a day a graha turns around on a nakshatra border', () => {
		// 1969-06-10, midnight to midnight at UTC-2: Mercury turns around just below 40 degrees.
		const start = julianDayUT(1969, 6, 10, 2);
		for (const node of ['true', 'mean'] as const) {
			const c = buildVedicChart({ ...at, jdUT: start + 0.5, node, day: { startJd: start, endJd: start + 1 } });
			const req = wire(vedicRequest(c, 'love', 'en', c.birthJd + 30 * DASHA_YEAR_DAYS));
			expect(parseReadingRequest(req), node).toEqual(req);
		}
	});
});

describe('sky requests', () => {
	// Imported lazily: the fixture needs the ephemeris, started in beforeAll above.
	const load = async () => (await import('./skyFixture')).skyFixture;

	it('accepts the page’s request as it is', async () => {
		const req = wire((await load())());
		expect(parseReadingRequest(req)).toEqual(req);
		const timeless = wire((await load())(false));
		expect(parseReadingRequest(timeless)).toEqual(timeless);
	});

	it('refuses anything that is not exactly the shape the page sends', async () => {
		const ok = wire((await load())());
		const bad: unknown[] = [
			{ ...ok, sky: { ...ok.sky, date: '2026-11-13' } },
			{ ...ok, sky: { ...ok.sky, daysFromToday: 731 } },
			{ ...ok, sky: { ...ok.sky, daysFromToday: 1.5 } },
			{ ...ok, sky: { ...ok.sky, transits: ok.sky.transits.slice(1) } },
			{ ...ok, sky: { ...ok.sky, transits: [ok.sky.transits[1], ok.sky.transits[0], ...ok.sky.transits.slice(2)] } },
			{ ...ok, sky: { ...ok.sky, contacts: [{ ...ok.sky.contacts[0], orb: 2.5 }] } },
			{ ...ok, sky: { ...ok.sky, contacts: [{ ...ok.sky.contacts[0], transit: 'mars' }] } },
			{ ...ok, sky: { ...ok.sky, contacts: [{ ...ok.sky.contacts[0], monthsToEnd: 61 }] } },
			{ ...ok, topic: 'personality' }
		];
		for (const b of bad) expect(parseReadingRequest(b)).toBeNull();
	});

	it('refuses houses or the Moon and angles for a chart without a birth time', async () => {
		const t = wire((await load())(false));
		const withHouse = { ...t, sky: { ...t.sky, transits: t.sky.transits.map((x: { house: number | null }) => ({ ...x, house: 1 })) } };
		expect(parseReadingRequest(withHouse)).toBeNull();
		const moon = { ...t, sky: { ...t.sky, coming: [{ transit: 'saturn', natal: 'moon', type: 'square', monthsToStart: 3 }] } };
		expect(parseReadingRequest(moon)).toBeNull();
	});
});
