import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { return9 } from './techniques.mjs';
import { davison29 } from './davison29.mjs';
import { route46, timeline46, pair46, counterpart46 } from './lives46.mjs';
const a = { birth: 2451545, lat: 51.5, lng: -0.12 },
	b = { birth: 2449556, lat: -33.86, lng: 151.2 };
test('route agrees with the Davison chart at halfway even for a younger first chart', () => {
	const q = route46(a, b),
		mid = davison29(a, b);
	assert.ok(q.km > 16900 && q.km < 17100);
	for (const key of ['lat', 'lng', 'jd']) assert.ok(Math.abs(q.path[50][key] - mid[key]) < 1e-8);
	assert.equal(q.path[100].jd, b.birth);
});
test('shortest route crosses the date line and reverses symmetrically', () => {
	const a = { birth: 1, lat: 0, lng: 179 },
		b = { birth: 4, lat: 0, lng: -179 };
	const q = route46(a, b);
	assert.ok(Math.abs(q.km - 222.39) < 0.01);
	assert.equal(Math.abs(q.path[50].lng), 180);
	assert.equal(q.path[67].lng, route46(b, a).path[33].lng);
});
test('coincident endpoints stay finite and antipodes are rejected', () => {
	assert.equal(route46(a, a).km, 0);
	assert.ok(route46(a, a).path.every((q) => Number.isFinite(q.lng)));
	assert.equal(route46(a, { ...b, lat: -a.lat, lng: a.lng + 180 }), null);
});
test('each chart has its own tropical return and one upcoming entry', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const position = (t) => {
		const [lon, , , speed] = sw.calc_ut(t, 0, 258);
		return { lon, speed };
	};
	const at = 2459911,
		births = [a.birth, b.birth];
	const events = timeline46(births, at, (born, t) => return9(born, t, position), 2400000, 2500000);
	assert.equal(events.filter((q) => q.jd > at).length, 2);
	assert.equal(events.filter((q) => q.age === 0).length, 2);
	for (const [i, q] of events.entries()) {
		if (i) assert.ok(q.jd > events[i - 1].jd);
		assert.ok(Math.abs(position(q.jd).lon - position(births[q.slot]).lon) < 1e-6);
	}
});
test('identical birth dates have independent selectable markers', () => {
	const events = timeline46([1, 1], 2, (b, t) => t, 0, 3),
		points = [];
	const ctx = new Proxy(
		{
			arc: (x, y, r) => {
				if (r === 5) points.push([x, y]);
			}
		},
		{ get: (o, k) => o[k] ?? (() => {}) }
	);
	const hit = pair46(
		{ clientWidth: 300, clientHeight: 300, getContext: () => ctx },
		{ events, at: 1, roll: 0, tilt: 50, labels: ['A', 'B'], dark: true, hover: -1 }
	);
	assert.equal(hit(...points[0]), 0);
	assert.equal(hit(...points[1]), 1);
});

test('a matching return beyond the displayed window can be followed within the supported dates', () => {
	const event = { slot: 0, age: 9, jd: 4000 };
	const result = counterpart46([event], event, [700, 2000], (birth, t) => t - 10, 0, 8000);
	assert.equal(result.slot, 1);
	assert.equal(result.age, 9);
	assert.ok(Math.abs(result.jd - (2000 + 9 * 365.2422)) < 1e-7);
	assert.equal(
		counterpart46([event], event, [700, 2000], () => 0, 0, 4500),
		null
	);
});
