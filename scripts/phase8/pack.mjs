const phase9 = process.argv.includes('--phase9');
import { packWidths } from './width.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { wrap } from './patches.mjs';
import { table } from '../phase7/table.mjs';
const base = table(readFileSync('.cache/sky7.bin'));
const chunks = [];
for (const year of [1899, 1999])
	for (let id = phase9 ? 2 : 4; id <= 9; id++) {
		const rows = JSON.parse(readFileSync('.cache/day8-' + year + '-' + id + '.json'));
		for (let j = 6; j < rows.length - 6; j++) {
			const [jd, lon] = rows[j];
			if (jd < (year === 1899 ? 2415020.5 : 2451544.5) || jd >= (year === 1899 ? 2451544.5 : 2488434.5)) continue;
			if (wrap(lon - rows[j - 1][1]) * wrap(rows[j + 1][1] - lon) > 0) continue;
			const record = Buffer.alloc(31);
			record[0] = id;
			record.writeUInt32LE(jd * 2, 1);

			for (let k = -6; k <= 6; k++) {
				const d = Math.round(wrap(rows[j + k][1] - base(jd + k, id).lon) * 1e7);
				assert(Math.abs(d) < 32768);
				record.writeInt16LE(d, 5 + (k + 6) * 2);
			}
			chunks.push(record);
		}
	}
const lon = packWidths(readFileSync('.cache/sky7.bin')),
	lat = readFileSync('.cache/lat8.bin');
const header = Buffer.alloc(8);
header.writeUInt32LE(lon.length);
header.writeUInt32LE(lat.length, 4);
const bytes = Buffer.concat([header, lon, lat, ...chunks]);
writeFileSync(phase9 ? '.cache/sky9.bin' : '.cache/sky8.bin', bytes);
writeFileSync(phase9 ? '.cache/sky9.sha' : '.cache/sky8.sha', createHash('sha256').update(bytes).digest('hex'));
console.log({ longitude: lon.length, latitude: lat.length, stations: chunks.length, total: bytes.length });
