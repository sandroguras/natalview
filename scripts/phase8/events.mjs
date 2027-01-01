const phase9 = process.argv.includes('--phase9');
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { Compact } from './engine.mjs';
import samples from './heldout.json' with { type: 'json' };
import { wrap } from './patches.mjs';
const model = new Compact(readFileSync(phase9 ? '.cache/sky9.bin' : '.cache/sky8.bin'));
const sw = new Swiss();
await sw.initSwissEph();
function root(speed) {
	let a = -0.1,
		b = 0.1;
	const initial = speed(a);
	assert(initial * speed(b) < 0);
	for (let i = 0; i < 32; i++) {
		const mid = (a + b) / 2;
		if (initial * speed(mid) < 0) b = mid;
		else a = mid;
	}
	return (a + b) / 2;
}
function reference(lons, wide) {
	const h = wide ? 0.1 : 0.05;
	const [a, b, d, e] = (wide ? [0, 1, 5, 6] : [1, 2, 4, 5]).map((i) => wrap(lons[i] - lons[3]));
	return root((t) => {
		const x = t / h;
		return (
			((8 * (d - b) - e + a) / 12 +
				x * ((16 * (b + d) - a - e) / 12 + x * ((e - a - 2 * (d - b)) / 4 + (x * (a + e - 4 * (d + b))) / 6))) /
			h
		);
	});
}
assert.equal(samples.length, 128);
const series = { compact: [], swiss: [], compactWide: [], swissWide: [], spread: [] };
for (const [id, jd, ...lons] of samples) {
	const a = reference(lons, false),
		b = reference(lons, true);
	const c = root((t) => model.grid(jd + t, id).speed),
		s = root((t) => sw.calc(jd + t, id, 258).longitudeSpeed);
	for (const [key, x] of Object.entries({
		compact: c - a,
		swiss: s - a,
		compactWide: c - b,
		swissWide: s - b,
		spread: a - b
	}))
		series[key].push(Math.abs(x) * 86400);
}
for (const [key, values] of Object.entries(series)) {
	values.sort((a, b) => a - b);
	console.log(key, { median: (values[63] + values[64]) / 2, p95: values[121], max: values.at(-1) });
}
