import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { optionalTables } from './assets.mjs';
import { optionalData } from './optional.mjs';
import stars from '../phase10/stars.json' with { type: 'json' };
import { asteroidTT, fixedStarTT } from 'sizuste-ephemeris';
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
