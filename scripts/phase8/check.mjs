const phase9 = process.argv.includes('--phase9');
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Compact } from './engine.mjs';
import { table, boundaries } from '../phase7/table.mjs';
import { unpack } from './unpack.mjs';
import { wrap } from './patches.mjs';
const bytes = readFileSync(phase9 ? '.cache/sky9.bin' : '.cache/sky8.bin'),
	end = 8 + bytes.readUInt32LE(0);
const original = table(readFileSync('.cache/sky7.bin')),
	decoded = table(bytes.subarray(8, end), unpack);
const model = new Compact(bytes);
assert.throws(() => new Compact(bytes.subarray(0, -1)));
function check(tt, id) {
	const { lon, speed } = model.grid(tt, id);
	assert(Number.isFinite(lon + speed));
	if (id < 10) assert(Object.values(model.sky(tt, id)).every(Number.isFinite));
}
function join(tt, id) {
	const t = tt - 1e-6,
		a = model.grid(t, id),
		b = model.grid(tt + 1e-6, id);
	assert(
		Math.abs(wrap(b.lon - a.lon) - a.speed * (tt + 1e-6 - t)) * 3600 < 0.00001,
		[tt, id, a.lon, b.lon].join(' ')
	);
}
for (const id of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 15, 17, 18, 19, 20]) {
	for (let t = boundaries[0]; t < boundaries.at(-1); t += 31) assert.deepEqual(decoded(t, id), original(t, id));
	check(boundaries[0], id);
	check(boundaries.at(-1) - 1 / 86400, id);
	for (const edge of boundaries.slice(1, -1))
		for (const d of [-15, 0, 15]) {
			check(edge + d, id);
			join(edge + d, id);
		}
}
for (let i = end + bytes.readUInt32LE(4); i < bytes.length; i += 31) {
	const t = bytes.readUInt32LE(i + 1) / 2;
	check(t, bytes[i]);
	join(t - 3, bytes[i]);
	join(t + 3, bytes[i]);
}
