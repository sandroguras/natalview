import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { periods, file, target } from './source.mjs';
const chunks = [];
for (const year of periods)
	for (let i = 0; i < 15; i++) {
		const fine = (year === 1899 || year === 1999) && i >= 3 && i < 10;
		const rows = JSON.parse(
			readFileSync(fine ? '.cache/fine7-' + year + '-' + i + '.json' : file(year, target(year, i)))
		);
		if (year === 1799 && i >= 8) rows.unshift(...JSON.parse(readFileSync('.cache/edge7-' + i + '.json')));
		const step = i === 1 ? 1 : i === 2 || fine ? 2 : 4;
		const order = i === 1 || i === 2 ? 6 : 4;
		const samples = rows.map(([t, v], k) => {
			assert.equal(t, rows[0][0] + step * k);
			assert(v >= 0 && v < 360);
			return Math.round(v * 1e6) % 360000000;
		});
		// The backward differences stay small even through the zero meridian.
		for (let p = 0; p < order; p++)
			for (let j = samples.length - 1; j > 0; j--)
				samples[j] = ((samples[j] - samples[j - 1] + 540000000) % 360000000) - 180000000;
		const bytes = [];
		for (const n of samples) {
			let v = (n << 1) ^ (n >> 31);
			while (v >= 128) {
				bytes.push(128 | (v & 127));
				v >>>= 7;
			}
			bytes.push(v);
		}
		const header = Buffer.alloc(12);
		header.writeUInt32LE(rows[0][0] * 2);
		header.writeUInt16LE(rows.length, 4);
		header[6] = step;
		header[7] = order;
		header.writeUInt32LE(bytes.length, 8);
		chunks.push(header, Buffer.from(bytes));
	}
const data = Buffer.concat(chunks);
writeFileSync('.cache/sky7.bin', data);
writeFileSync('.cache/sky7.sha', createHash('sha256').update(data).digest('hex'));
console.log(data.length);
