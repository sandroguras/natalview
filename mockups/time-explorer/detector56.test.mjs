import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from 'astronomy-engine';
import { readFileSync } from 'node:fs';
import { ice55 } from './tracks55.mjs';
import { array56, incoming56, hits56, duration56 } from './detector56.mjs';
const strings = array56(),
	events = ice55(readFileSync(new URL('./icecat55.csv', import.meta.url), 'utf8'));
test('86 distinct strings with 60 ordered sensors span 1450–2450 metres', () => {
	assert.equal(strings.length, 86);
	assert.equal(new Set(strings.map((q) => [q.x, q.y].join())).size, 86);
	for (const s of strings) {
		assert.equal(s.depths.length, 60);
		assert.ok(s.depths.every((d, i) => d >= 1450 && d <= 2450 && (!i || d > s.depths[i - 1])));
	}
	assert.equal(strings.filter((q) => q.depths[59] - q.depths[58] === 7).length, 8);
});
test('all 348 directions reproduce the South Pole horizon and ordered arrival times', () => {
	for (const event of events) {
		const v = incoming56(A, event);
		assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-9);
		const eq = A.RotateVector(
			A.Rotation_EQJ_EQD(event.jd - 2451545),
			A.VectorFromSphere(new A.Spherical(event.dec, event.ra, 1), event.jd - 2451545)
		);
		const hor = A.Horizon(
			event.jd - 2451545,
			new A.Observer(-90, 0, 0),
			A.EquatorFromVector(eq).ra,
			A.EquatorFromVector(eq).dec
		);
		assert.ok(Math.abs((Math.asin(v[2]) * 180) / Math.PI - hor.altitude) < 1e-6);
		const hits = hits56(strings, v, 80);
		assert.ok(
			hits.length > 0 &&
				hits.every((q, i) => q.t >= 0 && q.t <= 1 && q.rho <= 80 && (!i || q.us >= hits[i - 1].us))
		);
	}
});
test('photons reach a sensor on the axis at the particle crossing and off-axis later', () => {
	const sensors = [
		{ x: 0, y: 0, depths: [1800, 1950, 2100] },
		{ x: 30, y: 0, depths: [1950] }
	];
	const a = hits56(sensors, [0, 0, 1], 80);
	assert.deepEqual(
		a.map((q) => q.depth),
		[1800, 1950, 1950, 2100]
	);
	assert.equal(a[1].us, duration56 / 2);
	const times = Array.from({ length: 14801 }, (_, i) => (i / 10 + 1.32 * Math.hypot(740 - i / 10, 30)) / 299.792458);
	assert.ok(Math.abs(a[2].us - Math.min(...times)) < 1e-6);
	assert.equal(hits56(sensors, [0, 0, -1], 20)[0].depth, 2100);
});
