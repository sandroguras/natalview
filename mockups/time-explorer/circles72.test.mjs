import assert from 'node:assert/strict';
import test from 'node:test';
import { eligible72, display72 } from './circles72.mjs';
import * as A from 'astronomy-engine';
import Swiss from 'swisseph-wasm';
import { catalog23 } from './stars23.mjs';
import { locate23 } from './starPanel23.mjs';
import { planes72, project72, place72 } from './circles72.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const stars = catalog23(sw.SweModule.FS.readFile('/sweph/sefstars.txt', { encoding: 'utf8' }))
	.filter(eligible72)
	.map((q) => locate23(sw, q, 2451545, 2))
	.filter(Boolean);
const rings = planes72(A, 2451545, 51.5, 0);
test('great circles span orthogonal unit axes even for polar observers', () => {
	for (const lat of [-90, 0, 51, 90])
		for (const r of planes72(A, 2460000, lat, 111)) {
			assert.ok(Math.abs(Math.hypot(...r.u) - 1) < 1e-9);
			assert.ok(Math.abs(Math.hypot(...r.v) - 1) < 1e-9);
			assert.ok(Math.abs(r.u.reduce((sum, x, i) => sum + x * r.v[i], 0)) < 1e-9);
		}
});
test('local horizon angle and absolute altitude agree with Swiss at multiple epochs', () => {
	for (const jd of [2451545, 2460123, 2451000])
		for (const [lng, lat] of [
			[0, 51.5],
			[135, -30],
			[-75, 0]
		]) {
			const [hor, eq] = planes72(A, jd, lat, lng);
			const sun = sw.calc_ut(jd, 0, 2);
			const h = project72(hor, sun[0], sun[1]);
			const q = sw.azalt(jd, 0, [lng, lat, 0], 0, 15, sun);
			assert.ok(Math.abs(h.offset - Math.abs(q.trueAltitude)) < 0.005);
			assert.ok(Math.abs(((h.angle - q.azimuth + 360) % 360) - 180) < 0.005);
			assert.ok(Math.abs(project72(eq, sun[0], sun[1]).angle - sw.calc_ut(jd, 0, 2050)[0]) < 0.005);
		}
});
test('catalogue stars go to a single nearest circle, and planet latitude never excludes a planet', () => {
	const planets = [{ lon: 270, lat: 17, name: 'Sample' }];
	const marks = place72(rings, stars, planets, 5);
	assert.equal(marks.length, sw.catalogue === 'HYG 4.1' ? 120 : 159);
	// Cross-check completeness independently using the dot product with each plane normal.
	const ids = new Set(marks.slice(1).map((m) => m.id));
	for (const star of stars) {
		const rad = Math.PI / 180,
			lon = star.lon * rad,
			lat = star.lat * rad;
		const v = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
		const included = rings.some(({ u, v: b }) => {
			const normal = [u[1] * b[2] - u[2] * b[1], u[2] * b[0] - u[0] * b[2], u[0] * b[1] - u[1] * b[0]];
			return Math.abs(normal.reduce((sum, n, i) => sum + n * v[i], 0)) <= Math.sin(5 * rad);
		});
		assert.equal(ids.has(star.id), included, star.id);
	}
	assert.equal(marks[0].ring, 2);
	assert.equal(new Set(marks.map((q) => q.id)).size, marks.length);
	for (const q of marks.slice(1)) {
		assert.ok(q.offset <= 5 && q.angle >= 0 && q.angle < 360);
		assert.equal(q.offset, Math.min(...rings.map((r) => project72(r, q.lon, q.lat).offset)));
	}
	const view = display72(rings, marks, 4, marks[0].id);
	assert.ok(view.selected > 0);
	assert.equal(view.cells.length, view.visible.length + 1);
	assert.ok(view.cells.every((row) => row[2] !== 'Ecliptic'));
	assert.equal(display72(rings, marks, 15, null).selected, -1);
});
