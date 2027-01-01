import { latitude, scale } from './latitude.mjs';
import { path, spacing } from './source.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const chunks = [];
for (let p = 0; p < 6; p++)
	for (let id = 0; id < 10; id++) {
		const cache = '.cache/residual8-' + p + '-' + id + '.json';
		if (!existsSync(cache)) {
			const rows = JSON.parse(readFileSync(path(p, id)));
			if (p === 0 && id >= 8) rows.unshift(...JSON.parse(readFileSync(path('edge', id))));
			const values = rows.map(([tt, , lat], i) => {
				assert.equal(tt, rows[0][0] + spacing(id) * i);
				return (lat - latitude(tt, id)) * 3600;
			});
			writeFileSync(cache, JSON.stringify({ start: rows[0][0], values }));
		}
		const { start, values } = JSON.parse(readFileSync(cache));
		const stride = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2][id];
		const bytes = [];
		let prev = 0;
		for (let j = 0; j < values.length; j += stride) {
			const v = Math.round(values[j] * scale),
				d = v - prev;
			assert(Number.isInteger(v) && Math.abs(d) < 32768 && Math.abs(v) < 32768);
			if (d >= -127 && d < 128) bytes.push(d & 255);
			else bytes.push(128, d & 255, (d >> 8) & 255);
			prev = v;
		}
		const header = Buffer.alloc(11);
		header.writeUInt32LE(start * 2);
		header[4] = stride * spacing(id);
		header.writeUInt16LE(Math.ceil(values.length / stride), 5);
		header.writeUInt32LE(bytes.length, 7);
		chunks.push(header, Buffer.from(bytes));
		console.log(p, id, bytes.length);
	}
writeFileSync('.cache/lat8.bin', Buffer.concat(chunks));
