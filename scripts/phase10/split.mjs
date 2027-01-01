import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const bytes = readFileSync('.cache/sky9.bin');
const sha = (b) => createHash('sha256').update(b).digest('hex');
assert.equal(sha(bytes), '83a8d9edf2f78cbfa87bf641e3c9ee8344a32ca4e77b8aef2bd83ab9a4220e6e');
let end = 8;
for (let i = 0; i < 60; i++) end += 12 + bytes.readUInt32LE(end + 8);
const stations = 8 + bytes.readUInt32LE(0) + bytes.readUInt32LE(4);
const core = Buffer.concat([bytes.subarray(0, end), bytes.subarray(stations)]);
const extra = bytes.subarray(end, stations);
for (const b of [core, extra]) {
	console.log(sha(b), b.length);
	writeFileSync('static/sky-' + sha(b) + '.bin', b);
}
console.log(end);
