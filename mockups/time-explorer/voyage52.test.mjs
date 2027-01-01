import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { catalog23 } from './stars23.mjs';
import { catalog52, reception52, stops52, delay52, distance52, camera52, voyage52, limits52 } from './voyage52.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const planets = reception52(sw, 2451545);
test('sample geocentric light travel times and departure dates', () => {
	assert.equal(delay52(planets[9].km), '4 h 18 min');
	assert.ok(Math.abs(planets[9].seconds - 15501) < 2);
	assert.equal(planets[9].clock.slice(0, 5), '07:41');
	assert.ok(Math.abs(planets[1].seconds - 1.34) < 0.02);
	assert.ok(Math.abs(planets[0].seconds - 490) < 1);
	assert.ok(reception52(sw, 2451544.5)[9].departure < 2451544.5);
});
test('catalog has parallax distances and ordered camera stops', () => {
	const stars = catalog52(sw, catalog23(sw.SweModule.FS.readFile('/sweph/sefstars.txt', { encoding: 'utf8' })));
	assert.match(distance52(stars.find((s) => s.id === 'V645 Cen').km), /^4\.2/);
	assert.match(distance52(stars.find((s) => s.id === 'alCMa').km), /^8\.6/);
	assert.equal(stops52(planets, -1).length, 9);
	const stops = stops52(planets, 26);
	assert.equal(stops.length, 10);
	assert.ok(stops.every(([, v], i) => !i || v >= stops[i - 1][1]));
});
test('every camera stop renders finite coordinates and centers the focus', () => {
	const ctx = new Proxy(
		{ measureText: () => ({ width: 32 }) },
		{
			get: (obj, key) =>
				obj[key] ?? ((...args) => args.forEach((x) => assert.ok(typeof x !== 'number' || Number.isFinite(x))))
		}
	);
	const canvas = { clientWidth: 245, clientHeight: 300, getContext: () => ctx };
	const band = Array.from({ length: 360 }, (_, az) => ({ az, alt: 0 }));
	for (const [, range] of stops52(planets, 26)) {
		const { focus, project } = camera52(range, 15, 25);
		assert.ok(Math.hypot(...project(focus)) < 1e-8);
		const hit = voyage52(canvas, {
			range,
			roll: 15,
			tilt: 25,
			lat: 0,
			lng: 0,
			land: [],
			band,
			stars: [],
			planets: planets.map((q) => ({ ...q, az: 15, alt: 0 })),
			age: 26,
			selected: 9,
			hover: -1,
			dark: range === limits52[1]
		});
		assert.equal(hit(-40, -40), -1);
	}
});
