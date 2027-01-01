import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { doors73, room73, index73, visits73 } from './doors73.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const t = 2451545;
test('each sign triple has its own room', () => {
	const ids = new Set();
	for (let i = 0; i < 1728; i++) ids.add(index73([Math.floor(i / 144), Math.floor(i / 12) % 12, i % 12]));
	assert.equal(ids.size, 1728);
	assert.throws(() => index73([0, 1, -1]));
});
test('J2000 London room and subsequent annual return', () => {
	const signs = room73(sw, t, 51.5, 0);
	assert.deepEqual(signs, [9, 7, 0]);
	const windows = doors73(sw, t, 51.5, 0, signs, t - 400, t + 400);
	const w = windows.find((x) => x.at <= t && x.until > t);
	assert.ok(w && Math.abs((w.until - w.at) * 1440 - 52.38) < 0.01);
	assert.equal(windows.find((x) => x.at > t + 30).at.toFixed(1), '2451901.0');
});
test('every window starts and ends on a sign boundary, including wraparound', () => {
	for (const [lat, lng, signs] of [
		[0, 10, [0, 11, 0]],
		[55, 50, [11, 2, 11]],
		[-66, 135, [10, 7, 9]]
	]) {
		const windows = doors73(sw, t, lat, lng, signs, t - 400, t + 400);
		assert.ok(windows.length > 0);
		for (const w of windows) {
			assert.deepEqual(room73(sw, w.mid, lat, lng), signs);
			assert.notDeepEqual(room73(sw, w.at - 1e-6, lat, lng), signs);
			assert.notDeepEqual(room73(sw, w.until + 1e-6, lat, lng), signs);
		}
	}
	assert.equal(doors73(sw, t, 67, 0, [0, 0, 0], t - 400, t + 400), null);
});
test('cached search tracks time, location and room changes', () => {
	const search = visits73(sw, t - 900, t + 900);
	for (const [at, lat, signs] of [
		[t, 51.5, [9, 7, 0]],
		[t + 12, 51.5, [9, 7, 0]],
		[t + 13, -30, [9, 7, 0]],
		[t + 13, -30, [0, 3, 1]],
		[t + 200, -30, [0, 3, 1]]
	]) {
		const a = search(at, lat, 0, signs),
			b = doors73(sw, at, lat, 0, signs, t - 900, t + 900);
		assert.equal(a.length, b.length);
		assert.ok(a.every((w, i) => Math.abs(w.mid - b[i].mid) < 1e-6));
	}
});
