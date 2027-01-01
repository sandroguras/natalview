import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { deltaTSeconds } from '../phase8/engine.mjs';
import { Rotation_EQJ_ECL, RotateVector, Vector, MakeTime } from 'astronomy-engine';
import Explorer from '../phase10/node-explorer.mjs';
const e = new Explorer();
const rows = new Float64Array(readFileSync('.cache/check11.bin').buffer);
const sun = [],
	moon = [];
for (let i = 0; i < rows.length; i += 5) {
	const [tt, d, x, y, z] = rows.slice(i, i + 5),
		jd = tt - deltaTSeconds(tt) / 86400;
	const p = RotateVector(Rotation_EQJ_ECL(), new Vector(x, y, z, MakeTime(jd - 2451545)));
	const state = e.calc_ut(jd, 0, 2 | 16384 | 4096 | 16 | 32 | 256);
	sun.push(Math.hypot(...[p.x, p.y, p.z].map((v, k) => v - state[k] * 149597870.7)));
	moon.push(Math.abs(e.calc_ut(jd, 1, 2)[2] * 149597870.7 - d));
}
for (const [name, values] of Object.entries({ sun, moon })) {
	values.sort((a, b) => a - b);
	console.log(
		name,
		values.length,
		values[Math.floor(values.length / 2)],
		values[Math.floor(0.95 * values.length)],
		values.at(-1)
	);
	assert.equal(values.length, 1016);
	assert(values.at(-1) < (name === 'moon' ? 0.1 : 0.05));
}
