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
