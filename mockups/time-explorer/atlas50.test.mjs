import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as A from 'astronomy-engine';
import Swiss from 'swisseph-wasm';
import { boundaries50 } from './boundaries50.mjs';
import { frame50, atlas50, map50, arcs50 } from './atlas50.mjs';
const edges = boundaries50(
	readFileSync(new URL('../../node_modules/astronomy-engine/esm/astronomy.js', import.meta.url), 'utf8')
);
const atlas = atlas50(A, 2451545, edges);
test('the ecliptic crosses 13 unequal sectors without gaps even across Aries zero', () => {
	for (const t of [2378861, 2451545, 2597276]) {
		const { region } = frame50(A, t),
			arcs = arcs50(region);
		assert.equal(new Set(arcs.map((q) => q.symbol)).size, 13);
		assert.equal(arcs.length, 13);
		assert.equal(arcs.at(-1).end, arcs[0].start + 360);
		for (const q of arcs) {
			assert.equal(region(q.start + 0.00001).symbol, q.symbol);
			assert.equal(region(q.end - 0.00001).symbol, q.symbol);
			assert.notEqual(region(q.end + 0.00001).symbol, q.symbol);
		}
	}
	const oph = atlas.arcs.find((q) => q.symbol === 'Oph');
	assert.equal((oph.end - oph.start).toFixed(1), '18.6');
	assert.equal(frame50(A, 2451545).region(280.37).name, 'Sagittarius');
});
test('all 88 regions appear and plotted boundary midpoints separate the stated constellations', () => {
	assert.equal(atlas.labels.length, 88);
	const { region } = frame50(A, 2451545);
	for (const q of atlas.labels) assert.equal(region(q.lon, q.lat).symbol, q.symbol);
	for (const [a, b, x, y, u, v] of edges) {
		const samples = [-0.00001, 0.00001].map((delta) => {
			const ra = (x + u) / 2 + (x === u ? delta : 0),
				dec = (y + v) / 2 + (y === v ? delta : 0);
			const vec = A.VectorFromSphere(new A.Spherical(dec, ra, 1), 0);
			const p = A.SphereFromVector(
				A.RotateVector(A.Rotation_EQJ_ECT(0), A.RotateVector(A.Rotation_EQD_EQJ(-45655.74141261017), vec))
			);
			return region(p.lon, p.lat).symbol;
		});
		assert.deepEqual(samples, [a, b]);
	}
});
test('planet latitude and epoch match a direct J2000 equatorial lookup', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	for (const jd of [2451545, 2461406, 2500000]) {
		const { region } = frame50(A, jd);
		for (let i = 0; i < 10; i++) {
			const [lon, lat] = sw.calc_ut(jd, i, 2),
				[ra, dec] = sw.calc_ut(jd, i, 2 | 32 | 2048);
			assert.equal(region(lon, lat).symbol, A.Constellation(ra / 15, dec).symbol);
		}
	}
});
test('planet-centered map hits and finite projections at both phone and desktop sizes', () => {
	const c = new Proxy(
		{ measureText: (t) => ({ width: t.length * 6 }) },
		{
			get: (o, k) =>
				o[k] ??
				((...args) => args.filter((a) => typeof a === 'number').forEach((a) => assert.ok(Number.isFinite(a))))
		}
	);
	for (const w of [230, 820]) {
		const canvas = { clientWidth: w, clientHeight: 380, getContext: () => c };
		const hit = map50(canvas, {
			atlas,
			stars: [],
			planets: [{ lon: 30, lat: 2, region: 'Ari', glyph: '☉', color: 'gold' }],
			selected: 0,
			hover: -1,
			dark: w > 300,
			roll: 0,
			tilt: 47,
			zoom: 1
		});
		assert.equal(hit(w / 2, 190), 0);
		assert.equal(hit(1, 1), -1);
	}
});
