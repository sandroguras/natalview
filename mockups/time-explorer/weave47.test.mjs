import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { cycles47, events47, orbit47, weave47 } from './weave47.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const calc = (t, i, f = 2) => sw.calc_ut(t, i, f);
const birth = 2451545,
	end = 2461406;
test('J2000 lifetime totals agree with individually solved phases', () => {
	assert.deepEqual(cycles47(birth, end, calc), { orbits: 360, rungs: 668 });
	const phases = events47(birth, end, calc, false);
	assert.equal(phases.length, 668);
	for (const [i, e] of phases.entries()) {
		assert.equal(e.full, Boolean(i % 2));
		assert.ok(Math.abs(Math.sin(((calc(e.jd, 1)[0] - e.lon) * Math.PI) / 180)) < 1e-7);
	}
	assert.equal(cycles47(end, birth, calc).rungs, -668);
});
test('ascending and descending events are actual crossings', () => {
	const nodes = events47(birth, birth + 365, calc, true);
	assert.equal(nodes.length, 27);
	for (const e of nodes) {
		assert.ok(Math.abs(calc(e.jd, 1)[1]) < 1e-6);
		assert.equal(calc(e.jd + 0.001, 1)[1] < 0, e.full);
	}
});
test('the weave picks an orbit in CSS coordinates', () => {
	const at = orbit47(end, calc);
	assert.deepEqual(at.points[40], calc(end, 1).slice(0, 3));
	const ctx = new Proxy({}, { get: () => () => {} });
	const canvas = { clientWidth: 300, clientHeight: 400, getContext: () => ctx };
	const hit = weave47(canvas, {
		at,
		born: at,
		tracks: [{ points: [[0, 0, 0.00257]] }],
		roll: 0,
		tilt: 40,
		dark: true,
		signs: [],
		node: 0
	});
	assert.equal(hit(150 - 300 * 0.373, 192), 0);
	assert.equal(hit(0, 0), -1);
});
