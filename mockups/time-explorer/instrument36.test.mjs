import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { instrument36, bright36 } from './instrument36.mjs';
const s = new Swiss();
await s.initSwissEph();
s.set_sid_mode(1, 0, 0);
const t = 2451545;
test('the local meridian points up and the opposite tropic bounds either plate', () => {
	for (const lat of [-52, 0, 51]) {
		const ra = s.houses_ex(t, 2, lat, 0, 'E').ascmc[2];
		const v = instrument36(s, t, lat, 0, 0, [{ lon: ra, lat: 0 }]);
		assert.equal(v.stars[0].x, 0);
		assert.ok(v.stars[0].y < 0);
		assert.ok(Math.abs(Math.max(...v.belt.map((p) => Math.hypot(p.x, p.y))) - 1) < 1e-9);
		for (const point of v.grid[0]) {
			const k = Math.tan(((90 - v.eps) * Math.PI) / 360),
				r = Math.hypot(point.x, point.y);
			const dec = (lat < 0 ? -1 : 1) * (Math.PI / 2 - 2 * Math.atan(r / k));
			const ha = Math.atan2(point.x, -point.y);
			assert.ok(
				Math.abs(
					Math.sin(dec) * Math.sin((lat * Math.PI) / 180) +
						Math.cos(dec) * Math.cos((lat * Math.PI) / 180) * Math.cos(ha)
				) < 1e-7
			);
		}
	}
});
test('sidereal coordinates shift labels without moving the planets', () => {
	const a = instrument36(s, t, 51, 0, 0),
		b = instrument36(s, t, 51, 0, 65536);
	assert.ok(b.offset > 23 && b.offset < 25);
	a.planets.forEach(({ x, y, lon }, i) => {
		assert.equal(x, b.planets[i].x);
		assert.equal(y, b.planets[i].y);
		assert.ok(Math.abs(((lon - b.planets[i].lon + 360) % 360) - b.offset) < 0.001);
	});
});

test('only bright Bayer stars are drawn, excluding catalogue reference points', () => {
	for (const id of ['alCMa', 'ga-1Leo']) assert.ok(bright36({ id, mag: 1 }));
	for (const id of ['GPol', 'GP1958', 'GCRS00', 'SunPole', 'Test']) assert.ok(!bright36({ id, mag: 0 }));
	assert.ok(!bright36({ id: 'beLeo', mag: 3 }));
});
