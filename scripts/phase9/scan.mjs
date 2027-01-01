import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Compact } from '../phase8/engine.mjs';
import { wrap } from '../phase8/patches.mjs';
const m = new Compact(readFileSync(process.argv.includes('--phase12') ? '.cache/sky12.bin' : '.cache/sky9.bin'));
let count = 0;
for (let id = 2; id <= 9; id++) {
	const expected = [];
	for (const y of [1899, 1999]) {
		const data = JSON.parse(readFileSync('.cache/day8-' + y + '-' + id + '.json'));
		for (let i = 1; i < data.length - 1; i++) {
			const [t, x] = data[i];
			if (t < (y === 1899 ? 2415020.5 : 2451544.5) || t >= (y === 1899 ? 2451544.5 : 2488434.5)) continue;
			const prior = wrap(x - data[i - 1][1]),
				next = wrap(data[i + 1][1] - x);
			if (prior * next < 0) expected.push([t, Math.sign(next)]);
		}
	}
	let v = m.grid(2415020.5, id).speed;
	let index = 0;
	for (let t = 2415020.75; t <= 2488434.5; t += 0.25) {
		const w = m.grid(t, id).speed;
		assert(Number.isFinite(w));
		if (v * w < 0) {
			const [day, direction] = expected[index++];
			assert(Math.abs(t - 0.125 - day) < 0.7 && Math.sign(w) === direction);
		}
		v = w;
	}
	assert.equal(index, expected.length);
	count += index;
}
console.log('Matched daily reversals', count);
