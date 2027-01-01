import assert from 'node:assert/strict';
import test from 'node:test';
import * as A from 'astronomy-engine';
import Swiss from 'swisseph-wasm';
import { nodes74, descent74, step74 } from './descent74.mjs';
import { transform } from './atlas50.mjs';
test('opposite nodes lie on the Galactic and ecliptic planes of date', () => {
	for (const jd of [2378861, 2451545, 2597276]) {
		const nodes = nodes74(A, jd);
		const gal = A.CombineRotation(A.Rotation_ECT_EQJ(jd - 2451545), A.Rotation_EQJ_GAL());
		assert.ok(Math.abs(nodes[1] - nodes[0] - 180) < 1e-8);
		for (const lon of nodes) assert.ok(Math.abs(transform(gal, lon, 0).lat) < 1e-6);
	}
	assert.ok(Math.abs(nodes74(A, 2451545)[0] - 90) < 1);
});
test('only the gates change between traditional and measured modes', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const names = 'Sun Moon Mercury Venus Mars Jupiter Saturn'.split(' ');
	const read = (flag) => descent74(sw, A, 2451545, names, names, names, flag);
	const a = read(false),
		b = read(true);
	assert.deepEqual(a.levels.slice(1, 9), b.levels.slice(1, 9));
	assert.deepEqual(
		a.levels.slice(1, 8).map((m) => m.name),
		['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon']
	);
	assert.equal(a.levels[0].lon, 90);
	assert.equal(a.levels[9].lon, 270);
	assert.notEqual(a.levels[0].lon, b.levels[0].lon);
	assert.equal(a.cells[9][3], '');
	assert.equal(a.cells[5][3], sw.calc_ut(2451545, 0, 2)[0].toFixed(5));
});
test('playback bounds, speed, and reduced motion', () => {
	assert.equal(step74(2.5, 0, 1, true), 3);
	assert.equal(step74(8.99, 100, 2, false), 9);
	assert.equal(step74(0, 5000, 1, false), step74(0, 100, 1, false));
	assert.equal(step74(0, 50, 2, false), step74(0, 100, 1, false));
});
