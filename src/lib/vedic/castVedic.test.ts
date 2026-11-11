import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import type { BirthFormValue } from '$lib/form/types';
import { castVedic, localDay, VEDIC_SETTINGS } from './castVedic';

const lisbon = { id: null, label: 'Test place', lat: 38.72, lon: -9.13, tz: 'Europe/Lisbon' };
const form = (over: Partial<BirthFormValue> = {}): BirthFormValue => ({
	date: '1992-06-03', time: '07:40', place: lisbon, settings: { ...DEFAULT_SETTINGS, node: 'true' }, ...over
});

beforeAll(async () => {
	await initEphemeris();
});

describe('castVedic', () => {
	it('refuses an incomplete form', () => {
		expect(castVedic(form({ place: null })).kind).toBe('incomplete');
	});

	it('names a bad time zone', () => {
		expect(castVedic(form({ place: { ...lisbon, tz: 'Nowhere/Atlantis' } })).kind).toBe('timeZone');
	});

	it('casts a complete form with the Vedic settings', () => {
		const r = castVedic(form());
		if (r.kind !== 'ok') throw new Error(r.kind);
		expect(r.share.settings).toEqual(VEDIC_SETTINGS('true'));
		expect(r.chart.node).toBe('true');
		expect(r.chart.timeKnown).toBe(true);
		expect(r.chart.lagna).not.toBeNull();
		expect(r.meta.date).toBe('1992-06-03');
	});

	it('casts an unknown time from the whole local day', () => {
		const r = castVedic(form({ time: null }));
		if (r.kind !== 'ok') throw new Error(r.kind);
		expect(r.chart.timeKnown).toBe(false);
		expect(r.chart.lagna).toBeNull();
		expect(r.chart.dasha).toBeNull();
		expect(r.share.time).toBeNull();
	});
});

describe('localDay', () => {
	const noon = 2459302.0;
	it('is about one day wide across a clock change', () => {
		const d = localDay(form({ date: '2021-03-28', time: null }), noon);
		expect(d.endJd - d.startJd).toBeGreaterThan(0.9);
		expect(d.endJd - d.startJd).toBeLessThan(1.1);
	});

	it('survives a skipped midnight', () => {
		const sp = { ...lisbon, tz: 'America/Sao_Paulo', lat: -23.55, lon: -46.63 };
		const d = localDay(form({ date: '2018-11-04', time: null, place: sp }), noon);
		expect(d.endJd - d.startJd).toBeGreaterThan(0.9);
		expect(d.endJd - d.startJd).toBeLessThan(1.1);
	});

	it('survives a bad zone', () => {
		const d = localDay(form({ time: null, place: { ...lisbon, tz: 'Nowhere/Atlantis' } }), noon);
		expect(d).toEqual({ startJd: noon - 0.5, endJd: noon + 0.5 });
	});
});
