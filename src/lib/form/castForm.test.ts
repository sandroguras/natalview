import { describe, expect, it } from 'vitest';
import { pairFixture } from '$lib/astro/__fixtures__/pair';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { castForm } from './castForm';
import type { BirthFormValue } from './types';

const lisbon = { id: 2267057, label: 'Lisbon, Lisbon, Portugal', lat: 38.7167, lon: -9.1333, tz: 'Europe/Lisbon' };
const formB = (over: Partial<BirthFormValue> = {}): BirthFormValue => ({
	date: '1992-06-03', time: '07:40', place: lisbon, settings: { ...DEFAULT_SETTINGS, houseSystem: 'koch' }, ...over
});

describe('castForm', () => {
	it('casts the second person with the settings it is given, not the form’s', async () => {
		const { pairB, metaB, shareB } = await pairFixture();
		const r = castForm(formB(), DEFAULT_SETTINGS);
		if (r.kind !== 'ok') throw new Error(r.kind);
		expect(r.chart.points).toEqual(pairB.points);
		expect(r.chart.input.settings).toEqual(DEFAULT_SETTINGS);
		expect(r.meta).toEqual(metaB);
		expect(r.share).toEqual(shareB);
	});

	it('casts an unknown birth time at noon', async () => {
		const { pairBNoTime, metaBNoTime } = await pairFixture();
		const r = castForm(formB({ time: null }), DEFAULT_SETTINGS);
		if (r.kind !== 'ok') throw new Error(r.kind);
		expect(r.chart.input.timeKnown).toBe(false);
		expect(r.chart.points).toEqual(pairBNoTime.points);
		expect(r.meta).toEqual(metaBNoTime);
		expect(r.share.time).toBeNull();
	});

	it('refuses an incomplete form', () => {
		expect(castForm(formB({ place: null }), DEFAULT_SETTINGS).kind).toBe('incomplete');
		expect(castForm(formB({ date: '1992-06' }), DEFAULT_SETTINGS).kind).toBe('incomplete');
	});

	it('names a time zone it cannot use', () => {
		expect(castForm(formB({ place: { ...lisbon, tz: 'Nowhere/Atlantis' } }), DEFAULT_SETTINGS).kind).toBe('timeZone');
	});
});
