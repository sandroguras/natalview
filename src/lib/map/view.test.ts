import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { buildLines, skyAt, type MapLine } from '$lib/astro/lines';
import { anglesAt, linesNear, NEAR_KM, STRONG_KM } from './cityCheck';
import { mapFragment, readMapHash } from './mapLink';
import { clampView, MAP_BOTTOM, MAP_HEIGHT, MAP_TOP, MAX_ZOOM, nearestLine, panBy, scale, toMap, worldView, zoomAt } from './view';

const desk = { width: 1440, height: 552 };
const phone = { width: 358, height: 311 };

describe('the view', () => {
	it('fits the whole world on a wide box and the whole height on a phone', () => {
		expect(scale(worldView(), desk) * 360).toBeCloseTo(desk.width, 6);
		expect(scale(worldView(), phone) * MAP_HEIGHT).toBeCloseTo(phone.height, 6);
	});

	it('never shows past the north or south edge, and keeps zoom in range', () => {
		const v = clampView({ cx: 0, cy: -200, zoom: 4 }, phone);
		const half = phone.height / scale(v, phone) / 2;
		expect(v.cy - half).toBeCloseTo(MAP_TOP, 6);
		expect(clampView({ cx: 0, cy: 500, zoom: 4 }, phone).cy + half).toBeCloseTo(MAP_BOTTOM, 6);
		expect(clampView({ cx: 0, cy: 0, zoom: 99 }, phone).zoom).toBe(MAX_ZOOM);
		expect(clampView({ cx: 0, cy: 0, zoom: 0.2 }, phone).zoom).toBe(1);
	});

	it('pans across the 180° meridian without an edge', () => {
		const v = panBy({ cx: 175, cy: 0, zoom: 3 }, phone, -scale({ cx: 175, cy: 0, zoom: 3 }, phone) * 10, 0);
		expect(v.cx).toBeCloseTo(-175, 6);
	});

	it('zooms around the point under the finger', () => {
		const v = { cx: 10, cy: -20, zoom: 2 };
		const before = toMap(v, phone, 50, 80);
		const after = toMap(zoomAt(v, phone, 2, 50, 80), phone, 50, 80);
		expect(after.x).toBeCloseTo(before.x, 6);
		expect(after.y).toBeCloseTo(before.y, 6);
	});
});

describe('picking a line', () => {
	const mc: MapLine = { planet: 'venus', kind: 'mc', runs: [[{ lat: -60, lon: 170 }, { lat: 78, lon: 170 }]] };
	const ic: MapLine = { planet: 'venus', kind: 'ic', runs: [[{ lat: -60, lon: -10 }, { lat: 78, lon: -10 }]] };
	it('finds the nearest line within reach, on any copy of the world', () => {
		expect(nearestLine([mc, ic], 168, -20, 3)).toBe(mc);
		expect(nearestLine([mc, ic], -9, -20, 3)).toBe(ic);
		// 170° is the same line as −190° on the copy to the left.
		expect(nearestLine([mc, ic], -189, -20, 3)).toBe(mc);
		expect(nearestLine([mc, ic], 100, -20, 3)).toBeNull();
	});
});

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
			expect(n.strong).toBe(n.km < STRONG_KM + 5);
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
