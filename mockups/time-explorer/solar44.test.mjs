import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { solar44, light44, path44, dance44 } from './solar44.mjs';
const sw = new Swiss();
await sw.initSwissEph();
test('solar centre offset is a three-dimensional distance in solar radii', () => {
	const p = solar44(sw, 2451545);
	// Independent DE440s geometric vector, in units of the IAU nominal solar radius.
	if (sw.solarModel === 'DE440s') assert.ok(Math.abs(p.d - 1.648884285) < 0.000002);
	else assert.ok(Math.abs(p.d - 1.64872) < 0.0001);
	assert.ok(p.d > Math.hypot(p.x, p.y));
});
test('a solar radius separates centres at every crossing and direction agrees on both sides', () => {
	const { crossings } = path44(sw, 2461406, 60, 2400000, 2500000);
	assert.equal(crossings.length, 8);
	for (const q of crossings) {
		assert.ok(Math.abs(q.d - 1) < 1e-8);
		assert.equal(solar44(sw, q.jd - 0.01).d < 1, q.out);
		assert.equal(solar44(sw, q.jd + 0.01).d > 1, q.out);
	}
	const next = crossings.find((q) => q.jd > 2461406);
	// scripts/phase11/vectors.py solves the radius crossing directly in TDB.
	if (sw.solarModel === 'DE440s') assert.ok(Math.abs((next.jd - 2461472.5737037472) * 86400 + 69.184) < 2);
	else assert.equal(new Date((next.jd - 2440587.5) * 86400000).toISOString().slice(0, 16), '2027-03-07T23:40');
});
test('solar trace clips endpoints at both ends of the supported interval', () => {
	const q = path44(sw, 2451545, 60, 2451535, 2451555);
	assert.deepEqual(
		q.samples.map((p) => p.jd),
		[2451535, 2451549, 2451555]
	);
});
test('Swiss visual magnitude, lit fraction and diameter in arcseconds for Venus', () => {
	const v = light44(sw, 2451545, 3);
	assert.ok(Math.abs(v.mag + 4.066) < 0.001);
	assert.ok(Math.abs(v.lit - 0.758) < 0.001);
	assert.ok(Math.abs(v.diameter - 14.67) < 0.01);
	assert.equal(light44(sw, 2451545, 0).lit, 1);
});
test('the native buffer is freed on calculation failures', () => {
	let freed = false;
	const m = {
		_malloc: (bytes) => {
			assert.ok(bytes >= 416);
			return 8;
		},
		_free: (p) => {
			freed = p === 8;
		},
		ccall: () => -1
	};
	assert.equal(light44({ SweModule: m }, 2451545, 4), null);
	assert.ok(freed);
});
test('selecting a projected point chooses that time sample', () => {
	const ctx = new Proxy(
		{ createRadialGradient: () => ({ addColorStop() {} }) },
		{ get: (obj, k) => obj[k] ?? (() => {}) }
	);
	const path = path44(sw, 2451545, 20, 2451500, 2451600),
		now = path.samples[3];
	const hit = dance44(
		{ clientWidth: 390, clientHeight: 390, getContext: () => ctx },
		{ path, now, roll: 0, tilt: 90, dark: true }
	);
	assert.equal(hit(195 + now.x * 60, 195 - now.y * 60), 3);
	assert.equal(hit(0, 0), -1);
});
test('a crossing marker takes priority over coarser time samples', () => {
	const ctx = new Proxy(
		{ createRadialGradient: () => ({ addColorStop() {} }) },
		{ get: (obj, k) => obj[k] ?? (() => {}) }
	);
	const path = path44(sw, 2461406, 20, 2400000, 2500000),
		now = path.crossings[0];
	const hit = dance44(
		{ clientWidth: 390, clientHeight: 390, getContext: () => ctx },
		{ path, now, roll: 0, tilt: 90, dark: true }
	);
	assert.equal(hit(195 + now.x * 60, 195 - now.y * 60), path.samples.length);
});
test('a short grazing passage between two outside samples has two crossings', () => {
	const unit = 695700 / 149597870.7;
	const mock = { calc_ut: (t) => [(0.99 + (t - 7) ** 2) * unit, 0, 0, 2 * (t - 7) * unit, 0, 0] };
	const { crossings } = path44(mock, 7, 60, 0, 14);
	assert.deepEqual(
		crossings.map((q) => [q.jd.toFixed(1), q.out]),
		[
			['6.9', false],
			['7.1', true]
		]
	);
});
