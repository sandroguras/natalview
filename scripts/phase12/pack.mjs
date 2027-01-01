import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { wrap } from '../phase8/patches.mjs';
import { fit } from './fit.mjs';
import { core as oldCore } from './prior.mjs';
import { combine } from '../phase10/model.mjs';
const bytes = Buffer.from(
	combine(oldCore, readFileSync('static/sky-fe54ce324cc61e7c241e3d700d385a78fa50379faf46760727b6e2bbe25c4cbe.bin'))
);
const hash = (b) => createHash('sha256').update(b).digest('hex');
assert.equal(hash(bytes), '83a8d9edf2f78cbfa87bf641e3c9ee8344a32ca4e77b8aef2bd83ab9a4220e6e');
const start = 8 + bytes.readUInt32LE(0) + bytes.readUInt32LE(4);
for (let id = 2; id <= 9; id++) {
	const rows = new Map();
	for (let k = 0; k <= 16000; k += 8000) {
		const path = '.cache/phase12-' + id + '-' + k + '.json';
		if (!existsSync(path)) break;
		for (const [t, v] of JSON.parse(readFileSync(path))) rows.set(t, v);
	}
	for (let pos = start; pos < bytes.length; pos += 31) {
		if (bytes[pos] !== id) continue;
		const jd = bytes.readUInt32LE(pos + 1) / 2;
		const data = Array.from({ length: 10 }, (_, i) => rows.get(jd + (i - 4.5) / 4));
		assert(data.every(Number.isFinite));
		const c = fit(
			data.map((v) => wrap(v - data[4])),
			0.25
		);
		bytes[pos] = id | 128;
		bytes.writeUInt32LE(Math.round(((c[0] + data[4] + 360) % 360) * 1e7) % 3600000000, pos + 5);
		for (let i = 1; i < 6; i++) bytes.writeInt32LE(Math.round(c[i] * 1e10), pos + 5 + 4 * i);
		bytes.writeInt16LE(Math.round(c[6] * 1e10), pos + 29);
	}
}
const core = Buffer.concat([bytes.subarray(0, 1220056), bytes.subarray(start)]);
writeFileSync('.cache/sky12.bin', bytes);
writeFileSync('.cache/core12.bin', core);
console.log(hash(core), hash(bytes));
