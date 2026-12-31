import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from 'astronomy-engine';
import Swiss from 'swisseph-wasm';
import { pole51, poleStars51, horizon51, crossing51, globe51 } from './pole51.mjs';
import { catalog23 } from './stars23.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const stars = catalog23(sw.SweModule.FS.readFile('/sweph/sefstars.txt', { encoding: 'utf8' })).filter(
	(s) => s.mag < 4 && /^[a-z]{2}(?:-\d+)?[A-Z][a-zA-Z]{2}$/.test(s.id)
);
const epoch = 2451545;
const year = (y) => epoch + (y - 2000) * 365.25;
test('the sample Galactic center matches SkyStudio and a separate Swiss horizon conversion', () => {
	const { band } = horizon51(A, epoch, 51.50813645, -0.12812882, []);
	assert.equal(band.length, 360);
	assert.equal(Math.round(band[0].alt), 9);
	const { azimuth: az, trueAltitude: alt } = sw.azalt(
		epoch,
		1,
		[-0.12812882, 51.50813645, 0],
		0,
		15,
		[266.405, -28.936, 1]
	);
	assert.ok(Math.abs(az + 180 - band[0].az) < 0.02);
	assert.ok(Math.abs(alt - band[0].alt) < 0.02);
});
test('geometric crossings are strictly later with correct directions and limits', () => {
	for (const rising of [true, false]) {
		const t = crossing51(A, epoch, 51.5, 0, rising, epoch + 1);
		assert.ok(t > epoch && t < epoch + 1);
		const alt = (t) => horizon51(A, t, 51.5, 0, []).band[0].alt;
		assert.ok(Math.abs(alt(t)) < 0.0001);
		assert.equal(alt(t + 0.001) > alt(t - 0.001), rising);
		assert.equal(crossing51(A, epoch, 82, 0, rising, epoch + 1), null);
		assert.equal(crossing51(A, epoch, -82, 0, rising, epoch + 1), null);
		assert.equal(crossing51(A, epoch, 51.5, 0, rising, t - 0.01), null);
	}
});
test('long-term rotations are orthonormal, with independently checked star declinations', () => {
	for (let y = -11000; y <= 15000; y += 500) {
		const t = year(y),
			q = pole51(sw, t);
		assert.ok(Math.abs(Math.hypot(...q.pole) - 1) < 1e-8);
		assert.ok(Math.abs(Math.hypot(...q.equinox) - 1) < 1e-8);
		assert.ok(Math.abs(q.pole.reduce((s, v, k) => s + v * q.equinox[k], 0)) < 1e-8);
		const s = poleStars51(sw, t, [{ id: 'alUMi' }], q.pole)[0];
		const dec = sw.fixstar2_ut(',alUMi', t, 2 | 16 | 64 | 16384 | 2048)[1];
		assert.ok(Math.abs(s.distance - (90 - dec)) < 0.0001);
	}
});
test('closest bright stars change from Thuban to Polaris to Vega', () => {
	for (const [y, name] of [
		[-2800, 'Thuban'],
		[2000, 'Polaris'],
		[14000, 'Vega']
	]) {
		const q = pole51(sw, year(y)),
			s = poleStars51(sw, year(y), stars, q.pole);
		assert.equal(s[0].name, name);
		if (y === 2000) {
			assert.equal(s[0].distance.toFixed(1), '0.7');
			assert.equal(q.tilt.toFixed(2), '23.44');
		}
	}
});
test('projection stays finite and pole track is selectable', () => {
	const c = new Proxy(
		{},
		{
			get:
				() =>
				(...args) =>
					args.filter((x) => typeof x === 'number').forEach((x) => assert.ok(Number.isFinite(x)))
		}
	);
	const frame = pole51(sw, epoch),
		path = [{ ...frame, year: 2000 }];
	const hit = globe51(
		{ clientWidth: 300, clientHeight: 300, getContext: () => c },
		{
			dark: true,
			stars: [{ name: 'star', mag: 1, v: [1, 0, 0] }],
			frame,
			path,
			roll: -13,
			tilt: 30,
			hover: -1,
			signs: [],
			year: 2000
		}
	);
	assert.equal(hit(150, 150 - 300 * 0.394 * (frame.pole[2] * Math.cos(Math.PI / 6) + frame.pole[1] * 0.5)), 1);
	assert.equal(hit(1, 1), -1);
});
test('a grazing Galactic center pass shorter than a minute is found between samples', () => {
	const t = epoch + 0.002;
	const up = crossing51(A, t, 61.0678, 0, true, t + 1);
	const down = crossing51(A, t, 61.0678, 0, false, t + 1);
	assert.ok(up > t && down > up && (down - up) * 1440 < 1);
});
