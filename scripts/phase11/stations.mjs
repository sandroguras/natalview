import { readFileSync } from 'node:fs';
import { createModel } from '../phase10/model.mjs';
import { polynomial } from '../phase8/latitude.mjs';
import { wrap } from '../phase8/patches.mjs';
import stations from '../phase7/stations.json' with { type: 'json' };
import assert from 'node:assert/strict';
const model = createModel(
	readFileSync('static/sky-1f2298541545e62a060c0e0c4e465e26f5b375b13481c93791efa3bb8f89518c.bin')
);
function root(f) {
	let a = -0.1,
		b = 0.1;
	const s = f(a);
	assert(s * f(b) < 0);
	for (let i = 0; i < 35; i++) {
		const x = (a + b) / 2;
		if (f(x) * s > 0) a = x;
		else b = x;
	}
	return (a + b) * 43200;
}
function stats(errors) {
	const sorted = errors.map(Math.abs).sort((a, b) => a - b);
	return [
		(sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2,
		sorted[Math.ceil(0.95 * sorted.length) - 1],
		sorted.at(-1)
	];
}
const results = {};
for (const width of [0, 2, 3, 4, 5, 6]) {
	const errors = stations.map(({ id, jd, speed, acceleration, quadratic, cubic }) => {
		const ref = root((x) => speed + x * (acceleration + x * (quadratic + x * cubic)));
		const center = Math.floor(jd) + 0.5;
		const values = Array.from({ length: 13 }, (_, j) =>
			wrap(model.grid(center + j - 6, id).lon - model.grid(center, id).lon)
		);
		return (
			root((x) =>
				width ? polynomial(values, 6, jd - center + x, -width, width).rate : model.grid(jd + x, id).speed
			) - ref
		);
	});
	results[width ? 2 * width + 1 + ' samples' : 'current'] = stats(errors);
}
assert.equal(stations.length, 64);
assert(results.current[0] < 12 && results.current[1] < 165);
console.log(JSON.stringify(results, null, 2));
