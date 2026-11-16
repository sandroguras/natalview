import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { castForm } from '$lib/form/castForm';
import type { BirthFormValue } from '$lib/form/types';
import { vedicSigns } from './vedicSigns';

const chisinau = { id: null, label: 'Chisinau, Moldova', lat: 47.0056, lon: 28.8575, tz: 'Europe/Chisinau' };
const form = (over: Partial<BirthFormValue> = {}): BirthFormValue => ({
	date: '1986-05-17', time: '11:40', place: chisinau, settings: { ...DEFAULT_SETTINGS }, ...over
});

/** The same birth through the Western chart code with the sidereal zodiac: an independent path to the same signs. */
function siderealByWesternCode(f: BirthFormValue) {
	const r = castForm(f, { zodiac: 'sidereal-lahiri', houseSystem: 'whole-sign', node: f.settings.node });
	if (r.kind !== 'ok') throw new Error(r.kind);
	const sign = (id: string) => r.chart.points.find((p) => p.id === id)?.sign ?? null;
	return { sun: sign('sun'), moon: sign('moon'), asc: r.chart.input.timeKnown ? sign('asc') : null };
}

beforeAll(async () => {
	await initEphemeris();
});

describe('vedicSigns', () => {
	it('gives the sidereal Sun, Moon and Lagna of a saved birth', () => {
		const v = vedicSigns(form());
		expect(v).toEqual(siderealByWesternCode(form()));
		// Western Leo rising (the owner's screenshot) is Cancer in the Vedic chart.
		expect(v?.asc).toBe(3);
	});

	it('has no Lagna without a birth time', () => {
		expect(vedicSigns(form({ time: null }))?.asc).toBeNull();
	});

	it('gives nothing for a birth it cannot cast', () => {
		expect(vedicSigns(form({ place: null }))).toBeNull();
	});
});
