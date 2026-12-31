import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Swiss from 'swisseph-wasm';
import { catalogue69, fiber69, places69, sky69, light69, sphere69 } from './hopf69.mjs';
const { core, all } = catalogue69(
	JSON.parse(readFileSync(new URL('../../static/data/map/cities.json', import.meta.url), 'utf8')).cities
);
const site = { lat: 51.5, lng: 0 };
test('the home circle is horizontal, and every other circle passes through its disk once', () => {
	const rings = places69(site, core, all[0]);
	assert.equal(core.length, 32);
	for (const [i, r] of rings.entries()) {
		const [a, b] = [r.points[0], r.points[48]];
		if (i === 0) {
			assert.ok(r.points.every(([x, y, z]) => z === 0 && Math.abs(Math.hypot(x, y) - 1) < 1e-9));
			continue;
		}
		assert.ok(Math.hypot(...a) > 1 && Math.hypot(...b) < 1);
		const center = a.map((v, k) => (v + b[k]) / 2);
		for (const q of r.points) assert.ok(Math.abs(Math.hypot(...q.map((v, k) => v - center[k])) - r.radius) < 1e-8);
		assert.equal(r.points.filter((p) => p[2] > 1e-8).length, 47);
	}
});
test('duplicates and the singular antipode are excluded even at poles', () => {
	assert.equal(fiber69(site, { lat: -51.5, lng: 180 }), null);
	assert.equal(places69(site, [{ ...site, id: 1 }], null).length, 1);
	assert.equal(fiber69({ lat: 90, lng: -90 }, { lat: -90, lng: 42 }), null);
	assert.equal(places69(site, core, core[0]).length, 33);
});
test('sample sky matches daylight and edge cases', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const rows = sky69(sw, 2451545, places69(site, core), true);
	for (const [name, label] of [
		['Delhi', 'Sun on edge'],
		['Reykjavík', 'Sun on edge'],
		['New York City', 'Twilight'],
		['Cairo', 'Day'],
		['Beijing', 'Night']
	])
		assert.equal(rows.find((r) => r.name === name).state, label);
	assert.ok(rows.every((r) => r.planets.every((p) => Math.abs(Math.hypot(...p.point) - 1) < 1e-9)));
	assert.deepEqual(sphere69(0, 0), [0, 1, 0]);
	assert.equal(light69(-18), 'Twilight');
});
