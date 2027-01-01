import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { combine, createModel } from './model.mjs';
const read = (digest) => {
	const bytes = readFileSync('static/sky-' + digest + '.bin');
	assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
	return bytes;
};
const core = read('c8f272ceb11927c59cf17f7cbd3974b86f64a78e5b159d7ca80578fc29635059'),
	extra = read('fe54ce324cc61e7c241e3d700d385a78fa50379faf46760727b6e2bbe25c4cbe');
assert.equal(
	createHash('sha256').update(combine(core, extra)).digest('hex'),
	'83a8d9edf2f78cbfa87bf641e3c9ee8344a32ca4e77b8aef2bd83ab9a4220e6e'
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
