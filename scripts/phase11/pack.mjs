import { readFileSync, writeFileSync } from 'node:fs';
import { AstroTime, GeoMoon, Rotation_EQJ_ECL, RotateVector, Vector } from 'astronomy-engine';
import { EclipseEngine } from '../phase6/eclipse6.mjs';
import assert from 'node:assert/strict';
import { deltaTSeconds } from '../phase8/engine.mjs';
const read = (name) => new Float64Array(readFileSync('.cache/' + name + '11.bin').buffer);
const lunar = read('moon'),
	solar = read('sun');
const start = 2396768,
	au = 149597870.7;
const engine = new (class extends EclipseEngine {
	deltaTSeconds(jd) {
		return deltaTSeconds(jd);
	}
})();
const values = [];
function add(d) {
	const n = Math.round(d * 8);
	assert(Math.abs(n) < 32768);
	values.push(n);
}
for (let i = 0; i < lunar.length; i++) {
	const time = new AstroTime(start + i - 2451545);
	time.tt = start + i - 2451545;
	add(lunar[i] - GeoMoon(time).Length() * au);
}
for (let j = 0; j < solar.length; j += 6) {
	const tt = start + (j / 3) * 8;
	const v = RotateVector(Rotation_EQJ_ECL(), new Vector(...solar.slice(j, j + 3), new AstroTime(tt - 2451545)));
	const p = engine.solarState(tt - deltaTSeconds(tt) / 86400);
	[v.x, v.y, v.z].forEach((x, k) => add(16 * (x - p[k] * au)));
}
// Store the first three samples and signed third differences per coordinate.
const data = Buffer.alloc(values.length + 12);
let offset = 0;
function pack(series) {
	for (let i = 0; i < 3; i++) {
		data.writeInt16LE(series[i], offset);
		offset += 2;
	}
	for (let i = 3; i < series.length; i++)
		data.writeInt8(series[i] - 3 * series[i - 1] + 3 * series[i - 2] - series[i - 3], offset++);
}
pack(values.slice(0, lunar.length));
for (let k = 0; k < 3; k++) pack(values.slice(lunar.length).filter((_, i) => i % 3 === k));
assert.equal(offset, data.length);
writeFileSync('scripts/phase11/ranges.bin', data);
