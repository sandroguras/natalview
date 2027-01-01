import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Compact, names, deltaTSeconds } from './engine.mjs';
import { periods, file, target } from './source.mjs';
const bytes = readFileSync('.cache/sky7.bin');
assert.equal(createHash('sha256').update(bytes).digest('hex'), readFileSync('.cache/sky7.sha', 'utf8'));
assert.throws(() => new Compact(bytes.subarray(0, -1)), RangeError);
const model = new Compact(bytes);
const ids = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 15, 17, 18, 19, 20];
const start = [2378496.5, 2415020.5, 2451544.5, 2488434.5, 2524228.5, 2561117.5, 2597641.5];
const diff = (x, y) => ((x - y + 540) % 360) - 180;
let count = 0;
for (const [period, year] of periods.entries()) {
	for (const [i, id] of ids.entries()) {
		const fine = (year === 1899 || year === 1999) && i >= 3 && i < 10;
		const path = fine ? '.cache/fine7-' + year + '-' + i + '.json' : file(year, target(year, i));
		for (const [jd, lon] of JSON.parse(readFileSync(path))) {
			if (jd < start[period] || jd >= start[period + 1]) continue;
			const actual = model.grid(jd, id);
			assert(Math.abs(diff(actual.lon, lon)) <= 0.000000501);
			assert(Number.isFinite(actual.speed));
			count++;
		}
	}
}
console.log('Recovered grid positions', count);
for (const jd of start.slice(1, -1)) {
	const jumps = ids.map((id) => {
		const a = model.grid(jd - 0.000001, id),
			b = model.grid(jd, id);
		return { body: names[id], arcsec: Math.abs(diff(b.lon, a.lon) - a.speed * (jd - (jd - 0.000001))) * 3600 };
	});
	assert(Math.abs(deltaTSeconds(jd) - deltaTSeconds(jd - 1e-6)) < 0.001);
	console.log(jd, jumps.sort((a, b) => b.arcsec - a.arcsec)[0]);
}
for (const jd of [start[0], 2451545, start.at(-1) - 1 / 86400]) {
	for (const id of [...ids, 10, 11, 12])
		for (const zodiac of ['tropical', 'sidereal-lahiri']) {
			const { lon, speed } = model.bodyPosition(jd, names[id], zodiac);
			assert(lon >= 0 && lon < 360 && Number.isFinite(speed));
		}
}
assert.throws(() => model.grid(2597700, 1), RangeError);
