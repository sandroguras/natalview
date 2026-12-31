import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { foldDial, unwrapTrack, solarTrack, yearReturns, projected11 } from './instruments.mjs';
import { return9 } from './techniques.mjs';
test('a square and opposition coincide on the dial', () => {
	assert.deepEqual([-10, 80, 170, 260, 350].map(foldDial), [80, 80, 80, 80, 80]);
});
test('loop keeps continuity across Aries in either direction', () => {
	assert.deepEqual(
		unwrapTrack([
			[1, 359, 1],
			[2, 1, 2],
			[3, 358, 3]
		]),
		[
			[1, 359, 1],
			[2, 361, 2],
			[3, 358, 3]
		]
	);
});
test('tilt preserves 3D distances', () => {
	for (const t of [0, 30, 89]) assert.ok(Math.abs(Math.hypot(...projected11(3, 123, 4, t)) - 5) < 1e-9);
});
test('birthday stairs include the most recent solar return and its neighbors', () => {
	const pos = (t) => ({ lon: ((t * 360) / 365.2422) % 360, speed: 360 / 365.2422 });
	const times = yearReturns(2451545, 2461405, pos, return9);
	assert.equal(times.length, 9);
	assert.ok(times[4] <= 2461405 && times[5] > 2461405);
	for (let i = 1; i < times.length; i++) assert.ok(Math.abs(times[i] - times[i - 1] - 365.2422) < 1e-6);
});
test('eclipse line contains the maximum, stays geographic and splits at the date line', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	for (const t of [2460400, 2461405, 2462000]) {
		const track = solarTrack(sw, t);
		assert.ok(track && track.paths.flat().length > 100);
		assert.ok(track.paths[0][0][0] < track.peak && track.paths.at(-1).at(-1)[0] > track.peak);
		for (const path of track.paths)
			for (const [i, [, x, y]] of path.entries()) {
				assert.ok(Math.abs(x) <= 180 && Math.abs(y) <= 90);
				if (i) assert.ok(Math.abs(path[i - 1][1] - x) <= 180);
			}
	}
});
