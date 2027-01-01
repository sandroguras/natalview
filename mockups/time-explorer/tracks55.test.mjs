import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as A from 'astronomy-engine';
import Swiss from 'swisseph-wasm';
import { transform } from './atlas50.mjs';
import { ice55, rank55, ray55, gaps55, directions55 } from './tracks55.mjs';
const rows = ice55(readFileSync(new URL('icecat55.csv', import.meta.url), 'utf8'));
const sw = new Swiss();
await sw.initSwissEph();
const epoch = 2451545;
const [lon, lat] = sw.calc_ut(epoch, 1, 2);
const events = directions55(A, transform, rows, epoch);
test('IceCube subset has unique alert names, times, directions and valid uncertainty columns', () => {
	assert.equal(rows.length, 348);
	assert.equal(new Set(rows.map((q) => q.id)).size, rows.length);
	assert.ok(
		rows.every(
			(q) =>
				q.utc.slice(2, 10).replaceAll('-', '') === q.id.slice(2, 8) &&
				Math.min(q.raPlus, q.raMinus, q.decPlus, q.decMinus) > 0
		)
	);
	assert.throws(() => ice55('header\ninvalid'));
});
test('sample Moon longitude contact agrees with SkyStudio while actual angular distance is larger', () => {
	const [e] = rank55(events, { lon, lat }, 'Longitude', epoch, false);
	assert.equal(e.id, 'IC211117A');
	assert.equal(e.utc, '2021-11-17T03:50:57.184Z');
	assert.equal(e.energy, 195);
	assert.equal(e.lon.toFixed(2), '223.21');
	assert.equal(e.longitude.toFixed(2), '0.12');
	assert.equal(e.sky.toFixed(2), '11.21');
	const vector = A.RotateVector(A.Rotation_ECT_EQJ(0), A.VectorFromSphere(new A.Spherical(lat, lon, 1), 0));
	assert.ok(Math.abs(A.AngleBetween(vector, A.VectorFromSphere(new A.Spherical(e.dec, e.ra, 1), 0)) - e.sky) < 1e-8);
});
test('sorting and filters respect post-birth boundary and class', () => {
	const subset = rank55(events, { lon, lat }, 'Sky angle', 2459500, true);
	assert.ok(
		subset.length > 0 &&
			subset.every((q, i) => q.jd >= 2459500 && q.type.endsWith('-gold') && (!i || subset[i - 1].sky <= q.sky))
	);
	assert.equal(rank55(events, { lon, lat }, 'Energy', 0, false)[0].energy, 20310);
	assert.equal(rank55(events, { lon, lat }, 'Date', 2461000, false).length, 0);
	assert.equal(gaps55({ lon: 359, lat: 0 }, { lon: 1, lat: 0 }).longitude, 2);
});
test('solar chord is zero by day and reaches a diameter at the nadir', () => {
	const geo = [0, 51.5, 0],
		noon = ray55(sw, epoch, geo),
		night = ray55(sw, epoch + 0.5, geo);
	assert.equal(noon.km, 0);
	assert.ok(noon.alt > 15 && noon.alt < 16);
	assert.ok(night.km > 11000 && night.km < 12742);
	assert.equal(
		ray55({ calc_ut: () => [0, 0, 1], azalt: () => ({ trueAltitude: -90, azimuth: 0 }) }, epoch, geo).km,
		12742
	);
});
