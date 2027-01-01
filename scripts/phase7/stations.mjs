// Phase 3 held-out JPL quantity 31 quartics. The offsets are TT days.
import stations from './stations.json' with { type: 'json' };
import { readFileSync } from 'node:fs';
import { Compact } from './engine.mjs';
import Swiss from 'swisseph-wasm';
import assert from 'node:assert/strict';
const m = new Compact(readFileSync('.cache/sky7.bin'));
const swiss = new Swiss();
await swiss.initSwissEph();
function root(f) {
	let lo = -0.1,
		hi = 0.1;
	const first = f(lo);
	assert(first * f(hi) <= 0);
	for (let i = 0; i < 32; i++) {
		const mid = (lo + hi) / 2;
		if (first * f(mid) <= 0) hi = mid;
		else lo = mid;
	}
	return (lo + hi) / 2;
}
for (const name of ['compact', 'swiss']) {
	const errors = stations
		.map(({ id, jd, speed, acceleration, quadratic, cubic }) => {
			const reference = root((x) => speed + x * (acceleration + x * (quadratic + x * cubic)));
			const actual = root((x) =>
				name === 'compact' ? m.grid(jd + x, id).speed : swiss.calc(jd + x, id, 258).longitudeSpeed
			);
			return Math.abs(actual - reference) * 86400;
		})
		.sort((x, y) => x - y);
	console.log(name, {
		count: errors.length,
		median: (errors[31] + errors[32]) / 2,
		p95: errors[60],
		max: errors.at(-1)
	});
}
