import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { noonJd, transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { RING_BODIES, activeTransits, transitSpans } from '$lib/astro/transits';
import { skyPayload } from './skyPayload';

const JD = noonJd('2026-11-13');
beforeAll(async () => {
	await initEphemeris();
});

describe('skyPayload', () => {
	it('carries the day’s planets and contacts, never a date', () => {
		const chart = transitTestChart();
		const spans = transitSpans(chart, JD - 1500, JD + 1500);
		const p = skyPayload(chart, spans, JD, 12);
		expect(p.daysFromToday).toBe(12);
		expect(p.transits.map((t) => t.id)).toEqual(RING_BODIES);
		expect(p.transits.every((t) => Number.isInteger(t.house))).toBe(true);
		const active = activeTransits(chart, spans, JD);
		expect(p.contacts.map((c) => [c.transit, c.natal, c.type])).toEqual(active.map((a) => [a.transit, a.natal, a.type]));
		for (const c of p.contacts) {
			for (const k of ['monthsSinceStart', 'monthsToEnd'] as const) expect(Number.isInteger(c[k]) && c[k] >= 0 && c[k] <= 60).toBe(true);
			expect(c.monthsToExact === null || (Number.isInteger(c.monthsToExact) && c.monthsToExact >= 0)).toBe(true);
		}
		expect(p.coming.length).toBeLessThanOrEqual(5);
		expect(JSON.stringify(p)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
	});

	it('leaves out houses and the Moon and angles without a birth time', () => {
		const chart = transitTestChart(false);
		const p = skyPayload(chart, transitSpans(chart, JD - 1500, JD + 1500), JD, 0);
		expect(p.transits.every((t) => t.house === null)).toBe(true);
		for (const c of [...p.contacts, ...p.coming]) expect(['moon', 'asc', 'mc']).not.toContain(c.natal);
	});
});
