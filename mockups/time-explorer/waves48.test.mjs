import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { hz48, sum48, scan48, waves48 } from './waves48.mjs';

test('each cycle folds into the same octave', () => {
	assert.equal(hz48.length, 10);
	assert.ok(hz48.every((f) => f >= 8 && f < 16));
	assert.equal(hz48[0].toFixed(2), '8.51');
	assert.equal(hz48[1].toFixed(2), '13.15');
});
test('initial phases and the signed mean preserve cancellation', () => {
	const values = Array(10).fill(90);
	assert.equal(sum48(values, 0), 1);
	assert.equal(scan48(values).peak, 0);
	values.fill(270, 5);
	assert.equal(sum48(values, 0), 0);
});
test('sample peak at J2000 agrees with the reference to a tenth of a second', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const lons = hz48.map((_, i) => sw.calc_ut(2451545, i, 2)[0]);
	const { trace, peak } = scan48(lons);
	assert.equal(peak.toFixed(1), '59.2');
	assert.ok(Math.abs(sum48(lons, peak)) >= Math.max(...trace.map(Math.abs)) - 1e-6);
});
test('overview maps both endpoints and the middle to milliseconds, with selectable traces', () => {
	const lons = Array(10).fill(0),
		scan = scan48(lons);
	const c = new Proxy({}, { get: () => () => {} });
	const canvas = { clientWidth: 320, clientHeight: 350, getContext: () => c };
	for (const combined of [false, true]) {
		const hit = waves48(canvas, {
			lons,
			scan,
			dark: false,
			colors: [],
			glyphs: [],
			selected: -1,
			hover: -1,
			time: 60,
			combined,
			roll: 0,
			tilt: 70
		});
		assert.equal(hit(15, 50), 10);
		assert.equal(hit(160, 45), 30010);
		assert.equal(hit(305, 35), 60010);
		assert.equal(hit(0, 348), -1);
		if (!combined) assert.equal(hit(295, 160), 0);
	}
});
