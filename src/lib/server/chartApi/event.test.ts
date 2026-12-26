import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as chartModule from '$lib/astro/chart';
import { skyContacts } from '$lib/astro/contacts';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { computeChart } from './compute';
import {
	computeEventChart,
	handleEventChart,
	MAX_EVENT_BODY_CHARS,
	MAX_PEOPLE,
	parseEventRequest,
	type EventPerson,
	type EventRequest
} from './event';

vi.mock('$lib/astro/chart', async (orig) => {
	const real = await orig<typeof import('$lib/astro/chart')>();
	return { ...real, buildChart: vi.fn(real.buildChart) };
});

const NOW = new Date('2026-12-14T12:00:00Z');
const paris = { lat: 48.8566, lon: 2.3522, tz: 'Europe/Paris' };
const berlin = { lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' };
const anna: EventPerson = { id: 'a', date: '1990-05-17', time: '14:25', place: paris };
const ben: EventPerson = { id: 'b', date: '1994-11-02', time: null, place: null };
const base: EventRequest = { at: '2027-03-20T18:30Z', place: { lat: 52.52, lon: 13.405 }, people: [anna, ben] };

beforeAll(async () => {
	await initEphemeris();
});

const ok = (req: EventRequest, now = NOW) => {
	const reply = computeEventChart(req, now);
	if (reply.status !== 'ok') throw new Error(`expected ok, got ${JSON.stringify(reply)}`);
	return reply;
};

describe('computeEventChart', () => {
	it('casts a moment in the future with houses and aspects', () => {
		const { event } = ok(base);
		const chart = chartModule.buildChart({
			jdUT: julianDayUT(2027, 3, 20, 18.5),
			lat: 52.52,
			lon: 13.405,
			timeKnown: true,
			settings: DEFAULT_SETTINGS
		});
		expect(event.at).toBe('2027-03-20T18:30:00.000Z');
		expect(event.points.map((p) => p.id)).toEqual(chart.points.map((p) => p.id));
		event.points.forEach((p, i) => {
			// Under a thousandth of a second of arc for the planets; the angles turn 360° a day.
			expect(p.lon).toBeCloseTo(chart.points[i].lon, 5);
			expect(p.house).toBe(chart.points[i].house);
		});
		expect(event.cusps).toHaveLength(12);
		expect(event.aspects.length).toBe(chart.aspects.length);
		// The March equinox of 2027 is on the 20th at 20:25 UTC: the Sun is just short of 0° Aries.
		const sun = event.points.find((p) => p.id === 'sun')!;
		expect(sun.lon).toBeGreaterThan(359.8);
		expect(sun.sign).toBe(11);
	});

	it('gives a person the same birth chart as /api/chart', () => {
		const [a] = ok(base).people;
		const chart = computeChart(
			{ date: anna.date, time: anna.time, place: { id: null, name: 'Paris', ...paris }, lang: 'en' },
			'https://natalview.com'
		);
		if (chart.status !== 'ok') throw new Error('expected ok');
		expect(a.timeKnown).toBe(true);
		expect(a.points.map(({ id, lon, sign, house, retrograde }) => ({ id, lon, sign, house, retrograde }))).toEqual(
			chart.chart.points
		);
		expect(a.cusps).toEqual(chart.chart.cusps);
	});

	it('finds the contacts between the sky and each person', () => {
		const reply = ok(base);
		const sky = vi.mocked(chartModule.buildChart).mock.results.at(-3)!.value;
		const natal = vi.mocked(chartModule.buildChart).mock.results.at(-2)!.value;
		expect(reply.people[0].contacts).toEqual(skyContacts(sky, natal));
		expect(reply.people[0].contacts.length).toBeGreaterThan(0);
		expect(reply.people.map((p) => p.id)).toEqual(['a', 'b']);
	});

	it('casts an unknown time for noon: at the birth place, or in UTC without one', () => {
		const sunOf = (p: EventPerson) =>
			ok({ ...base, people: [p] }).people[0].points.find((x) => x.id === 'sun')!.lon;
		const noon = (h: number) =>
			chartModule.buildChart({
				jdUT: julianDayUT(1994, 11, 2, h),
				lat: 0,
				lon: 0,
				timeKnown: false,
				settings: DEFAULT_SETTINGS
			}).points[0].lon;
		expect(sunOf(ben)).toBeCloseTo(noon(12), 6);
		expect(sunOf({ ...ben, place: berlin })).toBeCloseTo(noon(11), 6);
		const [b] = ok({ ...base, people: [ben] }).people;
		expect(b.timeKnown).toBe(false);
		expect(b.cusps).toBeNull();
		expect(b.contacts.some((c) => c.natal === 'moon' || c.natal === 'asc' || c.natal === 'mc')).toBe(false);
	});

	it('takes past moments, and works without people', () => {
		expect(ok({ ...base, at: '2020-02-29T23:30:15Z', people: [] }).event.at).toBe('2020-02-29T23:30:15.000Z');
		expect(ok({ ...base, people: [] }).people).toEqual([]);
	});

	it('keeps the moment between 1900 and 366 days ahead', () => {
		const at = (x: string) => computeEventChart({ ...base, at: x }, NOW);
		expect(at('1899-12-31T23:59Z')).toEqual({ status: 'invalid', field: 'at' });
		expect(at('1900-01-01T00:00Z').status).toBe('ok');
		expect(at('2027-12-15T12:00Z').status).toBe('ok');
		expect(at('2027-12-15T12:01Z')).toEqual({ status: 'invalid', field: 'at' });
	});

	it('still refuses a birth date in the future or before 1900, and says whose', () => {
		for (const date of ['2026-12-16', '1899-12-31']) {
			expect(computeEventChart({ ...base, people: [anna, { ...ben, date }] }, NOW)).toEqual({
				status: 'invalid',
				field: 'date',
				person: 'b'
			});
		}
	});

	it('names the person whose birth time was skipped or repeated by the clocks', () => {
		const born = (date: string, overlap?: 'earlier' | 'later') =>
			computeEventChart({ ...base, people: [{ ...anna, date, time: '02:30', place: berlin, overlap }] }, NOW);
		// No suggested time: the first one after the gap can be on the next day, or fall within the gap's last minute.
		expect(born('2021-03-28')).toEqual({ status: 'gap', person: 'a' });
		expect(born('2021-10-31')).toEqual({
			status: 'overlap',
			person: 'a',
			earlierOffsetMinutes: 120,
			laterOffsetMinutes: 60
		});
		expect(born('2021-10-31', 'later').status).toBe('ok');
	});

	it.each([
		['noon was skipped', '2000-01-15', 'Africa/Khartoum'],
		['noon came twice', '1969-09-30', 'Pacific/Kwajalein'],
		['the whole day was skipped', '2011-12-30', 'Pacific/Apia']
	])('never stops at an unknown birth time, even when %s', (_, date, tz) => {
		const reply = ok({ ...base, people: [{ ...ben, date, place: { lat: 10, lon: 20, tz } }] });
		expect(reply.people[0].timeKnown).toBe(false);
		const [y, m, d] = date.split('-').map(Number);
		const noon = chartModule.buildChart({
			jdUT: julianDayUT(y, m, d, 12),
			lat: 0,
			lon: 0,
			timeKnown: false,
			settings: DEFAULT_SETTINGS
		});
		expect(reply.people[0].points[0].lon).toBeCloseTo(noon.points[0].lon, 6);
	});
});

describe('parseEventRequest', () => {
	const withPerson = (change: object) => ({ ...base, people: [{ ...anna, ...change }] });

	it('accepts a valid body, with or without seconds', () => {
		expect(parseEventRequest(base)).toEqual(base);
		expect(parseEventRequest({ ...base, at: '2027-03-20T18:30:45Z' })?.at).toBe('2027-03-20T18:30:45Z');
		expect(parseEventRequest({ ...base, people: [] })?.people).toEqual([]);
	});

	it.each([
		['no body', null],
		['a moment without Z', { ...base, at: '2027-03-20T18:30' }],
		['a moment with an offset', { ...base, at: '2027-03-20T18:30+01:00' }],
		['a day that does not exist', { ...base, at: '2027-02-30T18:30Z' }],
		['an hour that does not exist', { ...base, at: '2027-03-20T24:30Z' }],
		['no place', { ...base, place: null }],
		['a latitude out of range', { ...base, place: { lat: 91, lon: 0 } }],
		['no people list', { ...base, people: undefined }],
		[
			'too many people',
			{ ...base, people: Array.from({ length: MAX_PEOPLE + 1 }, (_, i) => ({ ...ben, id: `p${i}` })) }
		],
		['the same id twice', { ...base, people: [anna, { ...ben, id: 'a' }] }],
		['an empty id', withPerson({ id: '' })],
		['a long id', withPerson({ id: 'x'.repeat(65) })],
		['a birth date that does not exist', withPerson({ date: '1990-02-30' })],
		['a birth time that does not exist', withPerson({ time: '25:00' })],
		['a missing birth time', withPerson({ time: undefined })],
		['a birth time without a place', withPerson({ place: null })],
		['an unknown time zone', withPerson({ place: { ...paris, tz: 'Nowhere/City' } })],
		['an unknown overlap', withPerson({ overlap: 'both' })]
	])('refuses %s', (_, body) => {
		expect(parseEventRequest(body)).toBeNull();
	});
});

describe('handleEventChart', () => {
	const KEY = 'k'.repeat(64);
	const AUTH = `Bearer ${KEY}`;
	const deps = { key: KEY, now: NOW };
	const body = JSON.stringify(base);

	it('answers 401 without the key and never computes', async () => {
		vi.mocked(chartModule.buildChart).mockClear();
		for (const [auth, key] of [
			[null, KEY],
			['Bearer nope', KEY],
			['Bearer ', '']
		] as const) {
			const res = await handleEventChart(body, auth, { ...deps, key });
			expect(res.status).toBe(401);
			expect(await res.json()).toEqual({ error: 'unauthorized' });
		}
		expect(chartModule.buildChart).not.toHaveBeenCalled();
	});

	it('answers 400 for a huge body, broken JSON and a wrong shape', async () => {
		for (const raw of [' '.repeat(MAX_EVENT_BODY_CHARS + 1), '{nope', '{"at":"2027-03-20T18:30Z"}']) {
			const res = await handleEventChart(raw, AUTH, deps);
			expect(res.status).toBe(400);
			expect(await res.json()).toEqual({ error: 'bad_request' });
		}
	});

	it('answers a full list of people, uncached', async () => {
		const people = Array.from({ length: MAX_PEOPLE }, (_, i) => ({
			...anna,
			id: `person-${i}`,
			overlap: 'earlier'
		}));
		const res = await handleEventChart(JSON.stringify({ ...base, people }), AUTH, deps);
		expect(res.status).toBe(200);
		expect(res.headers.get('cache-control')).toBe('no-store');
		expect((await res.json()).people).toHaveLength(MAX_PEOPLE);
	});

	it('answers 500 when the engine fails, logging only the error kind', async () => {
		vi.mocked(chartModule.buildChart).mockImplementationOnce(() => {
			throw new TypeError('secret 1990-05-17');
		});
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const res = await handleEventChart(body, AUTH, deps);
		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ error: 'unavailable' });
		expect(JSON.stringify(log.mock.calls)).not.toContain('1990');
		log.mockRestore();
	});
});
