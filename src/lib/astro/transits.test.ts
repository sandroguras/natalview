import { beforeAll, describe, expect, it } from 'vitest';
import { noonJd, transitTestChart } from './__fixtures__/transitChart';
import { separation } from './aspects';
import { houseOf } from './chart';
import { bodyPosition, initEphemeris } from './ephemeris';
import {
	RING_BODIES, TRANSIT_ORBS, activeTransits, moonAt, natalTargets, orbAt, skyAt, transitSpans, type TransitSpan
} from './transits';

beforeAll(async () => {
	await initEphemeris();
});

const FROM = noonJd('2025-06-01');
const TO = noonJd('2028-12-31');
const near = (a: number, b: number) => Math.abs(a - b) <= 1;
const find = (spans: TransitSpan[], transit: string, natal: string, type: string) =>
	spans.filter((s) => s.transit === transit && s.natal === natal && s.type === type);

describe('skyAt', () => {
	it('matches the chart engine', () => {
		const jd = noonJd('2026-11-13');
		const sky = skyAt(jd, 'tropical');
		expect(sky.map((p) => p.id)).toEqual(RING_BODIES);
		for (const p of sky) expect(p.lon).toBeCloseTo(bodyPosition(jd, p.id, 'tropical').lon, 9);
		expect(sky.find((p) => p.id === 'saturn')!.retrograde).toBe(true);
		expect(sky.find((p) => p.id === 'sun')!.retrograde).toBe(false);
	});
});

describe('transitSpans', () => {
	it('joins the three passes of Uranus over the Ascendant into one span', () => {
		const spans = find(transitSpans(transitTestChart(), FROM, TO), 'uranus', 'asc', 'conjunction');
		expect(spans).toHaveLength(1);
		const [s] = spans;
		expect(near(s.start, noonJd('2026-07-04'))).toBe(true);
		expect(near(s.end, noonJd('2028-03-31'))).toBe(true);
		expect(s.exact).toHaveLength(3);
		['2026-08-13', '2026-10-09', '2027-05-20'].forEach((d, i) => expect(near(s.exact[i], noonJd(d))).toBe(true));
	});

	it('finds Saturn conjunct Venus with three exact moments', () => {
		const spans = find(transitSpans(transitTestChart(), FROM, TO), 'saturn', 'venus', 'conjunction');
		expect(spans).toHaveLength(1);
		const [s] = spans;
		expect(near(s.start, noonJd('2026-04-28'))).toBe(true);
		expect(near(s.end, noonJd('2027-02-27'))).toBe(true);
		['2026-05-16', '2026-10-10', '2027-02-07'].forEach((d, i) => expect(near(s.exact[i], noonJd(d))).toBe(true));
	});

	it('joins the passes of Neptune sextile the Midheaven across a retrograde gap', () => {
		const spans = find(transitSpans(transitTestChart(), noonJd('2024-01-01'), TO), 'neptune', 'mc', 'sextile');
		expect(spans).toHaveLength(1);
		const [s] = spans;
		expect(s.start).toBeLessThan(noonJd('2025-06-01'));
		expect(near(s.end, noonJd('2027-02-02'))).toBe(true);
		expect(s.exact).toHaveLength(3);
		['2025-04-23', '2025-09-20', '2026-02-23'].forEach((d, i) => expect(near(s.exact[i], noonJd(d))).toBe(true));
	});

	it('cuts a span at the window edge', () => {
		const [s] = find(transitSpans(transitTestChart(), FROM, TO), 'neptune', 'mc', 'sextile');
		expect(s.start).toBe(FROM);
	});

	it('refines exact moments to well under a hundredth of a degree', () => {
		const chart = transitTestChart();
		const spans = transitSpans(chart, FROM, TO);
		const picked = [
			...find(spans, 'uranus', 'asc', 'conjunction'),
			...find(spans, 'saturn', 'venus', 'conjunction'),
			...find(spans, 'neptune', 'mc', 'sextile')
		];
		for (const s of picked) for (const x of s.exact) expect(orbAt(chart, s, x)).toBeLessThan(0.01);
	});

	it('never targets the Moon or the angles without a birth time', () => {
		const chart = transitTestChart(false);
		const ids = natalTargets(chart).map((t) => t.id);
		expect(ids).toHaveLength(6);
		for (const gone of ['moon', 'asc', 'mc']) expect(ids).not.toContain(gone);
		for (const s of transitSpans(chart, FROM, TO)) expect(['moon', 'asc', 'mc']).not.toContain(s.natal);
	});
});

describe('sidereal charts', () => {
	it('compare sidereal with sidereal, each with its own moment’s ayanamsa', () => {
		const jd = noonJd('2026-11-13');
		const sid = transitTestChart(true, 'sidereal-lahiri');
		const trop = transitTestChart();
		const sidAsc = sid.points.find((p) => p.id === 'asc')!.lon;
		const expected = separation(bodyPosition(jd, 'uranus', 'sidereal-lahiri').lon, sidAsc);
		const t = { transit: 'uranus', natal: 'asc', type: 'conjunction' } as const;
		expect(orbAt(sid, t, jd)).toBeCloseTo(expected, 9);
		const shift = Math.abs(orbAt(sid, t, jd) - orbAt(trop, t, jd));
		expect(shift).toBeGreaterThan(0.4);
		expect(shift).toBeLessThan(0.5);
	});
});

describe('activeTransits', () => {
	it('keeps contacts in orb, closest relative to their orb first', () => {
		const chart = transitTestChart();
		const jd = noonJd('2026-11-13');
		const active = activeTransits(chart, transitSpans(chart, FROM, TO), jd);
		expect(active.length).toBeGreaterThan(0);
		for (const a of active) {
			expect(a.orb).toBeLessThanOrEqual(TRANSIT_ORBS[a.transit]);
			expect(a.closeness).toBeGreaterThanOrEqual(0);
			expect(a.closeness).toBeLessThanOrEqual(1);
			expect(a.applying).toBe(orbAt(chart, a, jd + 1 / 24) < a.orb);
		}
		const rel = active.map((a) => a.orb / TRANSIT_ORBS[a.transit]);
		expect(rel).toEqual([...rel].sort((x, y) => x - y));
	});
});

describe('moonAt', () => {
	it('gives the transit Moon’s sign and natal house', () => {
		const chart = transitTestChart();
		const jd = noonJd('2026-11-13');
		const lon = skyAt(jd, 'tropical').find((p) => p.id === 'moon')!.lon;
		expect(moonAt(chart, jd)).toEqual({ sign: Math.floor(lon / 30), house: houseOf(lon, chart.cusps!) });
		expect(moonAt(transitTestChart(false), jd).house).toBeNull();
	});
});
