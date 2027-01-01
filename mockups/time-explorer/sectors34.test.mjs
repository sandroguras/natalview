import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { phase34, interval34 } from './sectors34.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const geo = [-0.12812882, 51.50813645, 0];
test('J2000 London positions match reference and adjacent ingress directions', () => {
	const phases = Array.from({ length: 10 }, (_, i) => phase34(sw, 2451545, i, geo));
	assert.equal(Math.floor(phases[0]) + 1, 3);
	assert.deepEqual(
		phases.flatMap((v, i) => ([0, 3].includes(Math.floor(v)) ? [i] : [])),
		[2, 4]
	);
	for (let i = 0; i < 10; i++) {
		const phase = (t) => phase34(sw, t, i, geo);
		const { index, start, end } = interval34(2451545, phase);
		assert.ok(start <= 2451545 && end > 2451545);
		assert.equal(Math.floor(phase(start - 1 / 86400)), (index + 11) % 12);
		assert.equal(Math.floor(phase(end + 1 / 86400)), (index + 1) % 12);
		assert.ok(Math.abs(interval34(end + 1 / 86400, phase).start - end) < 1e-7);
	}
});
test('east, meridian, west and lower meridian transitions around a full day', () => {
	const phase = (t) => phase34(sw, t, 0, geo);
	let t = 2451545;
	const seen = new Set();
	for (let n = 0; n < 12; n++) {
		const { index, end } = interval34(t, phase);
		seen.add(index);
		const coord = sw.azalt(end, 0, geo, 0, 15, sw.calc_ut(end, 0, 2));
		if ([5, 11].includes(index)) assert.ok(Math.abs(coord.trueAltitude) < 0.001);
		if ([2, 8].includes(index)) assert.ok(Math.abs(Math.sin((coord.azimuth * Math.PI) / 180)) < 0.001);
		t = end + 1 / 86400;
	}
	assert.equal(seen.size, 12);
});
test('no fabricated sectors or transitions for missing or circumpolar positions', () => {
	assert.equal(phase34(sw, 2451545, 0, null), null);
	assert.equal(phase34(sw, 2451545, 0, [0, 80, 0]), null);
	assert.equal(
		interval34(0, () => null),
		null
	);
	assert.deepEqual(
		interval34(0, (t) => (t === 0 ? 3 : null)),
		{ index: 3, start: null, end: null }
	);
});
test('exact zero ingress stays in sector one', () => {
	const r = interval34(0, (t) => (12 + t * 12) % 12);
	assert.equal(r.index, 0);
	assert.equal(r.start, 0);
	assert.ok(Math.abs(r.end - 1 / 12) < 1e-8);
});
test('a short arc can cross multiple sectors between ten-minute samples', () => {
	const phase = (t) => (12.5 + t * 480) % 12;
	const r = interval34(0, phase);
	assert.ok(Math.abs(r.start + 1 / 960) < 1e-8);
	assert.ok(Math.abs(r.end - 1 / 960) < 1e-8);
	assert.equal(interval34(0, (t) => (t < 0 ? 4 : 0)).start, null);
});
