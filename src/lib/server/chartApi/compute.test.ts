import { beforeAll, describe, expect, it, vi } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { castForm } from '$lib/form/castForm';
import { parseShort } from '$lib/share/short';
import { resolveBirthTime } from '$lib/time/resolve';
import { computeChart, parseChartRequest } from './compute';
import type { ChartRequest } from './types';

vi.mock('$lib/astro/chart', async (orig) => ({ ...(await orig<typeof import('$lib/astro/chart')>()), buildChart: vi.fn((await orig<typeof import('$lib/astro/chart')>()).buildChart) }));

const ORIGIN = 'https://natalview.com';
const berlin = { id: 2950159, name: 'Berlin, Germany', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' };
const base: ChartRequest = { date: '1990-05-17', time: '14:25', place: berlin, lang: 'en' };

beforeAll(async () => {
	await initEphemeris();
});

describe('computeChart', () => {
	it('matches the site', () => {
		const reply = computeChart(base, ORIGIN);
		const site = castForm(
			{ date: base.date, time: base.time, place: { id: berlin.id, label: berlin.name, lat: berlin.lat, lon: berlin.lon, tz: berlin.tz }, settings: DEFAULT_SETTINGS },
			DEFAULT_SETTINGS
		);
		if (reply.status !== 'ok' || site.kind !== 'ok') throw new Error('expected ok');
		expect(reply.chart.points).toHaveLength(site.chart.points.length);
		site.chart.points.forEach((p, i) => {
			const a = reply.chart.points[i];
			expect(a).toEqual({ id: p.id, lon: p.lon, sign: p.sign, house: p.house, retrograde: p.retrograde });
		});
		expect(reply.chart.cusps).toEqual(site.chart.cusps);
		expect(reply.chart.moonUncertain).toBe(site.chart.moonUncertain);
		expect(reply.chart.offsetMinutes).toBe(site.share.offsetMinutes);
	});

	it('unknown time', () => {
		const reply = computeChart({ ...base, time: null }, ORIGIN);
		if (reply.status !== 'ok') throw new Error('expected ok');
		expect(reply.chart.timeKnown).toBe(false);
		expect(reply.chart.moonUncertain).toBe(true);
		expect(reply.chart.cusps).toBeNull();
		expect(reply.chart.points.some((p) => p.id === 'asc' || p.id === 'mc')).toBe(false);
	});

	it('skipped hour', () => {
		const req = { ...base, date: '2021-03-28', time: '02:30' };
		const expected = resolveBirthTime({ date: req.date, time: req.time, tz: berlin.tz, lon: berlin.lon });
		if (expected.status !== 'gap') throw new Error('expected gap');
		expect(computeChart(req, ORIGIN)).toEqual({ status: 'gap', suggestedTime: expected.suggestedTime });
	});

	it('repeated hour', () => {
		const req = { ...base, date: '2021-10-31', time: '02:30' };
		expect(computeChart(req, ORIGIN).status).toBe('overlap');
		const later = computeChart({ ...req, overlap: 'later' }, ORIGIN);
		if (later.status !== 'ok') throw new Error('expected ok');
		expect(later.chart.offsetMinutes).toBe(60);
	});

	it('date rules', () => {
		for (const date of ['1899-12-31', '2999-01-01', '2400-01-01']) {
			expect(computeChart({ ...base, date }, ORIGIN)).toEqual({ status: 'invalid', field: 'date' });
		}
	});

	it('carries the chosen offset in the link only for a repeated hour', () => {
		const req = { ...base, date: '2021-10-31', time: '02:30' };
		const offsetOf = (r: ChartRequest) => {
			const reply = computeChart(r, ORIGIN);
			if (reply.status !== 'ok') throw new Error('expected ok');
			return parseShort(new URL(reply.siteUrl).hash)?.offsetMinutes;
		};
		expect(offsetOf({ ...req, overlap: 'later' })).toBe(60);
		expect(offsetOf({ ...req, overlap: 'earlier' })).toBe(120);
		expect(offsetOf(base)).toBeUndefined();
	});

	it('throws when the engine fails', () => {
		vi.mocked(buildChart).mockImplementationOnce(() => {
			throw new Error('engine');
		});
		expect(() => computeChart(base, ORIGIN)).toThrow('engine');
	});

	it('siteUrl', () => {
		const ru = computeChart({ ...base, lang: 'ru' }, ORIGIN);
		if (ru.status !== 'ok') throw new Error('expected ok');
		expect(ru.siteUrl.startsWith('https://natalview.com/ru/#')).toBe(true);
		const link = parseShort(new URL(ru.siteUrl).hash);
		expect(link?.date).toBe(base.date);
		expect(link?.time).toBe(base.time);
		expect(link?.place).toMatchObject({ kind: 'id', id: berlin.id });
		const en = computeChart(base, ORIGIN);
		if (en.status !== 'ok') throw new Error('expected ok');
		expect(en.siteUrl.startsWith('https://natalview.com/#')).toBe(true);
	});

	it('uses coordinates in the link when the place has no id', () => {
		const r = computeChart({ ...base, place: { ...berlin, id: null } }, ORIGIN);
		if (r.status !== 'ok') throw new Error('expected ok');
		expect(parseShort(new URL(r.siteUrl).hash)?.place).toEqual({ kind: 'coords', lat: berlin.lat, lon: berlin.lon, tz: berlin.tz });
	});
});

describe('parseChartRequest', () => {
	it('accepts a valid body', () => {
		expect(parseChartRequest(base)).toEqual({ ...base, overlap: undefined });
	});
	it('rejects bad bodies', () => {
		expect(parseChartRequest({ ...base, place: undefined })).toBeNull();
		expect(parseChartRequest({ ...base, time: '25:00' })).toBeNull();
		expect(parseChartRequest({ ...base, date: '2021-2-3' })).toBeNull();
		expect(parseChartRequest({ ...base, lang: 'xx' })).toBeNull();
		expect(parseChartRequest({ ...base, place: { ...berlin, lat: Infinity } })).toBeNull();
		expect(parseChartRequest(null)).toBeNull();
	});
});
