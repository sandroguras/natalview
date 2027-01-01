import { test } from 'node:test';
import assert from 'node:assert/strict';
import { knotPoint68, zodiac68 } from './zodiac68.mjs';
import Swiss from 'swisseph-wasm';
const same = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])) < 1e-10;
test('the continuous knot closes only once and has three major and four minor turns', () => {
	const keys = new Set();
	for (let i = 0; i < 360; i++) {
		const p = knotPoint68(i);
		assert.ok(same(p, knotPoint68(i + 360)));
		keys.add(p.map((v) => v.toFixed(8)).join('/'));
	}
	assert.equal(keys.size, 360);
	const { bands, hoops } = zodiac68([], true);
	for (const [i, b] of bands.entries()) {
		assert.ok(same(b.points.at(-1), bands[(i + 1) % 12].points[0]));
		for (const j of [b.element, b.quality]) assert.ok(hoops[j].points.some((x) => same(x, b.points[24])));
	}
});
test('half-open sign boundaries, wrap and unique membership per element and quality', () => {
	const { planets, hoops } = zodiac68([-1, 0, 29.999, 30, 359.999, 360], false);
	assert.deepEqual(
		planets.map((p) => p.sign),
		[11, 0, 0, 1, 11, 0]
	);
	assert.deepEqual(
		hoops.map((h) => h.signs.length),
		[3, 3, 3, 3, 4, 4, 4]
	);
	for (const group of [hoops.slice(0, 4), hoops.slice(4)])
		assert.deepEqual(group.flatMap((h) => h.members).sort(), [0, 1, 2, 3, 4, 5]);
});
test('J2000 Earth hoop contains Sun, Mercury and Saturn', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const { hoops } = zodiac68(
		Array.from({ length: 10 }, (_, i) => sw.calc_ut(2451545, i, 2)[0]),
		true
	);
	assert.deepEqual(hoops[1].members, [0, 2, 6]);
});
