import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse58, position58, location58, field58, trace58 } from './field58.mjs';
const rows = parse58(readFileSync(new URL('igrf58.txt', import.meta.url), 'utf8'));
const near = (x, y, tol) => assert.ok(Math.abs(x - y) < tol, x + ' differs from ' + y);
test('IGRF-14 surface strength, declination and inclination match ppigrf 2.2.0 on January 1', () => {
	assert.equal(rows.length, 195);
	for (const [year, lat, lon, F, D, I] of [
		[2025, 0, 0, 31835.4043, -4.013694, -30.165667],
		[2000, 51.5, 0, 48302.7626, -3.118384, 66.493062],
		[1975, -33, 151, 57496.297, 11.54397, -63.601955],
		[2028, 75, 60, 57857.0905, 35.975843, 83.553131]
	]) {
		const q = trace58(field58(rows, year), lat, lon);
		near(q.strength[0], F, 0.1);
		near(q.declination, D, 0.001);
		near(q.inclination, I, 0.001);
	}
});
test('conjugate returns to the origin when traced backwards', () => {
	const m = field58(rows, 2018.3),
		q = trace58(m, 39, -80);
	assert.ok(q.closed);
	const end = location58(q.track.at(-1)),
		back = location58(trace58(m, end.lat, end.lon).track.at(-1));
	near(end.km, 0, 0.001);
	near(back.lat, 39, 0.0001);
	near(back.lon, -80, 0.0001);
	assert.ok(q.distance.every((d, i) => !i || d > q.distance[i - 1]));
});
test('WGS84 and finite polar paths with explicit cutoff', () => {
	for (const lat of [-90, -53, 0, 71, 90]) {
		const p = location58(position58(lat, 121));
		near(p.lat, lat, 1e-7);
		near(p.km, 0, 1e-6);
		const q = trace58(field58(rows, 1900), lat, 121);
		assert.ok(q.strength.every(Number.isFinite));
	}
	const polar = trace58(field58(rows, 2028), 75, 60);
	assert.equal(polar.closed, false);
	near(Math.hypot(...polar.track.at(-1)), 10, 1e-8);
	for (const y of [1899, 2030.1, NaN]) assert.throws(() => field58(rows, y), RangeError);
});
test('dipole conserves r / cos²(magnetic latitude)', () => {
	const q = trace58(field58(rows, 2030, true), 35, 53);
	const shell = (p) => {
		const r = Math.hypot(...p);
		return r / (1 - (p.reduce((v, x, i) => v + x * q.axis[i], 0) / r) ** 2);
	};
	for (const p of q.track) near(shell(p), shell(q.track[0]), 1e-6);
});
