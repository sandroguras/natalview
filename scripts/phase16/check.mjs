import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { optionalTables } from './assets.mjs';
import { optionalData } from './optional.mjs';
import stars from '../phase10/stars.json' with { type: 'json' };
import { asteroidTT, fixedStarTT, orbitalElementsTT, localEclipseUT, localLunarEclipseUT } from 'sizuste-ephemeris';
import Explorer from '../phase10/node-explorer.mjs';
const manifest = optionalTables('.cache/check16');
const requests = [];
let bad = true;
const api = optionalData(manifest, stars, async (url) => {
	requests.push(url);
	if (bad) return new Response(new Uint8Array(3));
	return new Response(readFileSync('.cache/check16' + url));
});
assert.equal(requests.length, 0);
await assert.rejects(api.asteroidTT(2451545, 5), /Invalid optional/);
bad = false;
await Promise.all(
	[5, 5].map(async (id) => assert.deepEqual(await api.asteroidTT(2451545, id), asteroidTT(2451545, id)))
);
assert.equal(requests.length, 2);
assert.equal(api.ready, false);
await Promise.all([api.prepareStars(), api.prepareStars()]);
assert.equal(requests.length, 4);
assert.deepEqual(api.apparent(2451545, 'alCMa'), fixedStarTT(2451545, 'Sirius'));
assert.equal((await api.starOccultations(new Explorer(), 'alVir', 2451544.5, 2462502.5)).length, 59);
assert.equal(requests.length, 4);
const engine = new Explorer();
const india = await api.sidereal(engine);
assert.equal(requests.length, 5);
assert.equal(await api.sidereal(engine), india);
assert.equal(india.panchangaDay(2460310.5, 5.5, { lat: 28, lon: 77 }).tithi, 20);
assert.equal(india.housesUT(2451545, 37, -33, 'sripati').cusps.length, 12);
assert.equal(india.panchangaTransitions(2460310.5, 2460676.5).length, 1865);
engine.jyotish = india;
assert.ok(Math.abs(engine.longitudeSpeed(2451545, 1, 65794).lon - engine.calc_ut(2451545, 1, 65794)[0]) < 0.00001);
const sky = engine.skyEvents;
assert.ok(Math.abs(sky.nextLongitudeTT(2451545, 0, 0) - 2451623.816895) < 0.0001);
assert.equal(sky.nextMoonNodeTT(2451545).ascending, false);
assert.equal(sky.nextLunarApsisTT(2458860.25).kind, 'perigee');
assert.ok(Math.abs(sky.phenomenaTT(2451545, 1).elongation - 57.20426) < 0.001);
assert.ok(Math.abs(india.equationOfTime(2451545) + 197.11) < 0.1);
const geo = [37, -33, 0];
const h = engine.azalt(2451545, 1, geo, 0, 15, [101, -16]);
const direction = engine.azalt_rev(2451545, 1, geo, [h.azimuth, h.trueAltitude]);
assert.ok(Math.abs(direction.ra - 101) < 1e-8 && Math.abs(direction.dec + 16) < 1e-8);
const dallas = sky.localEclipseUT(2460409.25, { lat: 32.78, lon: -96.8 });
assert.equal(dallas.kind, 'total');
assert(dallas.c2.jdUT < dallas.peak.jdUT && dallas.c3.jdUT > dallas.peak.jdUT);
assert.equal(india.housesUT(2451545, 37, -33, 'carter').systemUsed, 'carter');
assert.ok(Math.abs(india.ayanamshaTT(2451545, 'true-pushya') - 22.723224) < 0.00001);
assert.ok(Math.abs(engine.gauquelin_sector(2451545, 1, '', 2, 0, [0, 15, 0]) - 15.9976) < 0.001);
assert.ok(Math.abs(engine.light(2458849.5, 3).mag + 3.973) < 0.005);

const site = { lat: 32.78, lon: -96.8 };
assert.deepEqual(await api.localSolarUT(engine, 2460409.25, site), localEclipseUT(2460409.25, site));
assert.equal(requests.length, 6);
await Promise.all(
	[2, 8, 14].map(async (id) =>
		assert.deepEqual(await api.orbitalElementsTT(2451545, id), orbitalElementsTT(2451545, id))
	)
);
assert.equal(requests.length, 8);

const convention = { mass: 'horizons' };
assert.deepEqual(await api.orbitalElementsTT(2451545, 8, convention), orbitalElementsTT(2451545, 8, convention));
for (const lon of [-90, 0, 75]) {
	const location = { lat: 35, lon };
	assert.deepEqual(
		await api.localLunarEclipseUT(engine, 2459891.96, location),
		localLunarEclipseUT(2459891.96, location)
	);
}
assert.equal(requests.length, 9);

const spica = await api.localOccultationUT(engine, 2460505.5, { lat: 30, lon: -120 }, 'alVir');
assert.ok(Math.abs(spica.c1.jdUT - 2460505.617837979) < 1 / 86400);
assert.ok(Math.abs(sky.timedGauquelinUT(2451545, 1, { lat: 35, lon: -90 }) - 6.508599165439471) < 0.001);
assert.equal(requests.length, 9);

// Both components share a display name. Their identifiers must stay distinct.
for (const key of ['HYG7736', 'HYG118084', 'HYG122']) {
	assert.deepEqual(api.apparent(2451545, key), fixedStarTT(2451545, key));
}
for (const id of [8, 9, 11, 12, 15, 19, 29, 52]) {
	assert.deepEqual(await api.asteroidTT(2451545, id), asteroidTT(2451545, id));
}
assert.equal(requests.length, 17);
