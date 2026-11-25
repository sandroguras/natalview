import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { buildLines, skyAt } from '$lib/astro/lines';
import { anglesAt, linesNear, NEAR_KM, STRONG_KM } from './cityCheck';
import { mapFragment, readMapHash } from './mapLink';

describe('the city check', () => {
	beforeAll(initEphemeris);
	it('lists lines within reach, nearest first, strong under 300 km, rounded to 10 km', () => {
		const lines = buildLines(skyAt(julianDayUT(1991, 6, 21, 12.6667)));
		const near = linesNear(lines, { lat: 38.72, lon: -9.14 });
		expect(near.length).toBeGreaterThan(0);
		for (let i = 1; i < near.length; i++) expect(near[i].km).toBeGreaterThanOrEqual(near[i - 1].km);
		for (const n of near) {
			expect(n.km).toBeLessThanOrEqual(NEAR_KM);
			expect(n.km % 10).toBe(0);
			expect(n.strong).toBe(n.km < STRONG_KM);
		}
		// At this invented moment the Sun is overhead just west of Lisbon.
		expect(near[0].line.planet).toBe('sun');
		expect(near[0].line.kind).toBe('mc');
		expect(near[0].side).toBe('west');
	});

	it('gives the chart’s angles at another place', () => {
		const a = anglesAt(julianDayUT(1991, 6, 21, 12.6667), { lat: 38.72, lon: -9.14 }, 'tropical');
		// Near local noon at the June solstice: the Midheaven in Cancer, the Rising in Libra.
		expect(a).toEqual({ rising: 6, mc: 3 });
	});
});

describe('map links', () => {
	it('carry the birth and drop the settings', () => {
		const frag = mapFragment({
			v: 1, date: '1991-06-21', time: '14:40', offsetMinutes: 120, offsetSet: false, tz: 'Europe/Berlin', placeId: null,
			placeLabel: '50.1, 8.7', lat: 50.1, lon: 8.7, settings: { zodiac: 'sidereal-lahiri', houseSystem: 'koch', node: 'mean' }
		});
		expect(frag).toBe('1991-06-21_1440_50.1,8.7,Europe/Berlin');
		expect(readMapHash('#' + frag)?.date).toBe('1991-06-21');
		expect(readMapHash('#compatibility')).toBeNull();
		expect(readMapHash('')).toBeNull();
	});
});
