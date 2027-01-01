import test from 'node:test';
import assert from 'node:assert/strict';
import { harmonics42, bloom42 } from './bloom42.mjs';
const series = (...angles) => harmonics42(angles.map((lon) => ({ lon })));
test('square cancels below order four and coincides at every fourth order', () => {
	for (const q of series(0, 90, 180, 270)) assert.ok(Math.abs(q.strength - (q.order % 4 ? 0 : 1)) < 1e-12);
});
test('rotating a chart preserves all 24 strengths across the zodiac seam', () => {
	const a = series(359, 1, 116, 178),
		b = series(16, 18, 133, 195);
	assert.equal(a.length, 24);
	a.forEach((q, i) => assert.ok(Math.abs(q.strength - b[i].strength) < 1e-12));
	assert.deepEqual(a[1].angles, [358, 2, 232, 356]);
});
test('ten coincident planets remain individually selectable on narrow and wide canvases', () => {
	for (const w of [230, 700]) {
		const locations = [];
		const ctx = new Proxy(
			{ fillText: (t, x, y) => locations.push([x, y]) },
			{ get: (obj, k) => obj[k] ?? (() => {}) }
		);
		const planets = Array.from({ length: 10 }, () => ({ lon: 355, glyph: 'X', color: 'red' }));
		const hit = bloom42(
			{ clientWidth: w, clientHeight: 300, getContext: () => ctx },
			{
				dark: true,
				planets,
				roll: 30,
				tilt: 35,
				selected: 0,
				hover: -1,
				signs: [],
				series: harmonics42(planets),
				order: 24
			}
		);
		locations.forEach((p, i) => assert.equal(hit(...p), i));
		assert.equal(hit(0, 0), -1);
	}
});
test('a harmonic point selects its order independently of the planet badges', () => {
	const tips = [];
	const ctx = new Proxy(
		{
			arc: (x, y, r) => {
				if (r === 4) tips.push([x, y]);
			}
		},
		{ get: (obj, k) => obj[k] ?? (() => {}) }
	);
	const planets = [{ lon: 0, glyph: 'X', color: 'red' }];
	const hit = bloom42(
		{ clientWidth: 700, clientHeight: 550, getContext: () => ctx },
		{
			dark: true,
			planets,
			roll: 0,
			tilt: 35,
			selected: 0,
			hover: -1,
			signs: [],
			series: harmonics42(planets),
			order: 19
		}
	);
	assert.equal(hit(...tips[0]), 19);
});
