import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { combine, createModel } from './model.mjs';
const read = (digest) => {
	const bytes = readFileSync('static/sky-' + digest + '.bin');
	assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
	return bytes;
};
const core = read('1f2298541545e62a060c0e0c4e465e26f5b375b13481c93791efa3bb8f89518c'),
	extra = read('fe54ce324cc61e7c241e3d700d385a78fa50379faf46760727b6e2bbe25c4cbe');
assert.equal(
	createHash('sha256').update(combine(core, extra)).digest('hex'),
	'db4387e3edf19022dcf5a05899af7af9826dec94e229128e887b5af4b55e7839'
);
const a = createModel(core),
	b = createModel(core, extra);
for (const id of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 15, 17, 18, 19, 20]) {
	for (let t = 2378496.625; t < 2524197.5; t += 31) assert.deepEqual(a.grid(t, id), b.grid(t, id));
	for (const jd of [2415020.5, 2451544.5, 2488434.5])
		for (const d of [-15, -1 / 86400, 0, 1 / 86400, 15]) assert.deepEqual(a.grid(jd + d, id), b.grid(jd + d, id));
	assert.throws(() => a.grid(2550000, id), /not initialised/);
	assert(Number.isFinite(b.grid(2550000, id).lon));
}
assert.throws(() => a.sky(2451545, 0), /not initialised/);
assert(Number.isFinite(b.sky(2451545, 0).ra));
// The browser embeds the same station records that the Node library loads separately.
const stations = readFileSync(new URL(import.meta.resolve('sizuste-ephemeris/data/stations.bin')));
assert.equal(stations.length, 3660 * 31);
assert(core.subarray(1220056).equals(stations), 'NatalView and Sizuste station data differ');
