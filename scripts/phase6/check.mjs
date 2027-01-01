import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as primary from 'sizuste-ephemeris';
import { Model, names } from './model.mjs';
const bytes = readFileSync('.cache/dense.bin');
const model = new Model(bytes, primary);
assert.throws(() => new Model(bytes.subarray(1), primary), RangeError);
assert.throws(() => model.bodyPosition(2597642, 'juno', 'tropical'), RangeError);
const targets = [10, 301, 199, 299, 499, 599, 699, 799, 899, 999, '2060;', '1;', '2;', '3;', '4;'];
const ids = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 15, 17, 18, 19, 20];
let checks = 0;
for (const start of [1799, 2100]) {
	for (const [i, id] of ids.entries()) {
		const data = JSON.parse(readFileSync('.cache/table-' + start + '-' + targets[i] + '.json'));
		for (let k = 5; k < data.length - 6; k++) {
			const [tt, lon] = data[k];
			const point = model.grid(tt, id);
			assert.ok(Math.abs(point.lon - Math.round(lon * 1e6) / 1e6) < 1e-9);
			assert.ok(Number.isFinite(point.speed));
			checks++;
		}
	}
}
console.log('Grid points checked', checks);
for (const jd of [2400000.75, 2415020.49, 2415020.5, 2488434.49, 2488434.5, 2510000]) {
	for (const zodiac of ['tropical', 'sidereal-lahiri']) {
		for (const id of [...ids, 10, 11, 12]) {
			const at = (d) => model.bodyPosition(jd + d, names[id], zodiac);
			const { lon, speed } = at(0);
			assert.ok(lon >= 0 && lon < 360 && Number.isFinite(speed));
			if (!model.use(jd)) {
				// Stay within one model even at the switch to the extended table.
				const displacement = (d) => ((at(d).lon - lon + 540) % 360) - 180;
				const diff = model.use(jd - 0.001)
					? (4 * displacement(0.001) - displacement(0.002)) / 0.002
					: (displacement(0.001) - displacement(-0.001)) / 0.002;
				assert.ok(Math.abs(speed - diff) < 0.0001, [jd, names[id], speed, diff].join(' '));
			}
		}
		for (const lat of [-72, 35, 69]) {
			const house = model.houseData(jd, lat, 22, 'placidus', zodiac);
			assert.ok(house.cusps.length === 12 && house.cusps.every(Number.isFinite));
			assert.equal(house.systemUsed, Math.abs(lat) >= 66.5 ? 'porphyry' : 'placidus');
		}
	}
}
const eclipse = model.nextEclipse(2460400, 'sun');
assert.equal(eclipse.kind, 'total');
assert.ok(Math.abs(eclipse.jd - 2460409.262) < 0.001);
console.log('Chart and eclipse smoke checks passed');
