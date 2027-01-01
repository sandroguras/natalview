import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { rising32 } from './rising32.mjs';
import { check43, delta43, hour43 } from './hour43.mjs';
const rows = Array.from({ length: 12 }, (_, index) => ({ index, at: index / 12, end: (index + 1) / 12 }));
test('at ingress the new sign is active and uncertainty spans the seam', () => {
	assert.deepEqual(check43(rows, 0, 5).possible, [0, 11]);
	assert.deepEqual(check43(rows, 1 / 12, 0).possible, [1]);
	assert.equal(check43(null, 0, 15), null);
	assert.equal(check43(rows, 1, 15), null);
	assert.deepEqual(check43(rows, 0.9999, 30).possible, [0, 11]);
});
test('clock crank turns both ways across the angle seam', () => {
	assert.equal(delta43(179, -179), 2);
	assert.equal(delta43(-179, 179), -2);
	assert.equal(delta43(17, 17), 0);
});
test('London noon matches the Aries confidence window', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const jd = 2451545;
	const sample = rising32(jd, 51.5074, (t) => sw.houses_ex(t, 2, 51.5074, -0.1278, 'E').ascmc[0]);
	const v = check43(sample, jd, 60);
	assert.equal(v.row.index, 0);
	assert.ok(Math.abs(v.before - 42) < 2 && Math.abs(v.after - 11) < 2);
	assert.deepEqual(v.possible, [0, 1, 11]);
	assert.deepEqual(check43(sample, jd, 5).possible, [0]);
});
test('clock hit testing rejects globe and maps positions to elapsed time', () => {
	const ctx = new Proxy({}, { get: () => () => {} });
	const hit = hour43(
		{ clientWidth: 400, clientHeight: 400, getContext: () => ctx },
		{ rows, at: 0.125, margin: 30, labels: [], signs: [], lat: 0, lng: 0, land: [], dark: true }
	);
	assert.equal(hit(200, 200), null);
	assert.equal(hit(200, 30), 0.25);
	assert.equal(hit(350, 200), 0.5);
	assert.equal(hit(200, 350), 0.75);
});
test('a measured neighbouring cycle takes precedence over repeating the current one', () => {
	const adjacent = [
		{ index: 10, at: -0.1, end: -0.01 },
		{ index: 11, at: -0.01, end: 0 }
	];
	assert.deepEqual(check43(rows, 0, 20, adjacent).possible, [0, 10, 11]);
});
