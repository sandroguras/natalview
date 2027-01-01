import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createModel } from '../phase10/model.mjs';
import { fit } from './fit.mjs';
import { wrap } from '../phase8/patches.mjs';
import old from '../phase7/stations.json' with { type: 'json' };
import dense from './dense.json' with { type: 'json' };
import hourly from './hourly.json' with { type: 'json' };
import validation from './validation.json' with { type: 'json' };

const bytes = readFileSync('static/sky-1f2298541545e62a060c0e0c4e465e26f5b375b13481c93791efa3bb8f89518c.bin');
const current = createModel(bytes);
const engines = { sizuste: (jd, id) => current.grid(jd, id).speed };
if (process.argv.includes('--compare')) {
	const prior = createModel((await import('./prior.mjs')).core);
	engines.phase11 = (jd, id) => prior.grid(jd, id).speed;
	const { default: Swiss } = await import('swisseph-wasm');
	const sw = new Swiss();
	await sw.initSwissEph();
	engines.swiss = (jd, id) => sw.calc(jd, id, 258).longitudeSpeed;
}
function root(f) {
	let a = -0.1,
		b = 0.1;
	const s = f(a);
	assert(s * f(b) < 0);
	for (let i = 0; i < 35; i++) {
		const m = (a + b) / 2;
		if (s * f(m) > 0) a = m;
		else b = m;
	}
	return (a + b) * 43200;
}
function reference(v) {
	const c = fit(
		v.map((x) => wrap(x - v[0])),
		v.length === 5 ? 0.05 : 0.125,
		v.length === 5 ? 4 : 6
	);
	return root((x) => c.slice(1).reduceRight((s, a, i) => s * x + (i + 1) * a, 0));
}
function stats(values) {
	const s = values.map(Math.abs).sort((a, b) => a - b);
	return {
		n: s.length,
		median: (s[s.length / 2 - 1] + s[s.length / 2]) / 2,
		p95: s[Math.ceil(0.95 * s.length) - 1],
		max: s.at(-1)
	};
}
const sets = {
	original: old.map(({ id, jd, speed, acceleration, quadratic, cubic }) => [
		id,
		jd,
		root((x) => speed + x * (acceleration + x * (quadratic + x * cubic)))
	]),
	dense: dense.map(([id, t, ...v]) => [id, t, reference(v)]),
	hourlyFive: hourly.map(([id, t, ...v]) => [id, t, reference(v.slice(7, 12))]),
	hourlyDense: hourly.map(([id, t, ...v]) => [id, t, reference([...v.slice(0, 7), v[9], ...v.slice(12)])]),
	freshFive: validation.map(([id, t, ...v]) => [id, t, reference(v.slice(7, 12))]),
	freshDense: validation.map(([id, t, ...v]) => [id, t, reference([...v.slice(0, 7), v[9], ...v.slice(12)])])
};
assert.deepEqual(
	Object.values(sets).map((set) => set.length),
	[64, 192, 256, 256, 256, 256]
);
for (const [id, t, ...v] of [...validation, ...hourly]) {
	assert.equal(v.length, 19);
	assert(!dense.some(([body, jd]) => id === body && Math.abs(jd - t) < 1));
}
const report = {};
for (const [key, set] of Object.entries(sets)) {
	report[key] = {};
	for (const [name, speed] of Object.entries(engines)) {
		const errors = set.map(([id, t, ref]) => root((x) => speed(t + x, id)) - ref);
		report[key][name] = {
			...stats(errors),
			byBody: Object.fromEntries(
				Array.from({ length: 8 }, (_, i) => [i + 2, stats(errors.filter((_, j) => set[j][0] === i + 2))])
			)
		};
	}
}
console.log(JSON.stringify(report, null, 2));
// Guard the original score and the tails of the independent dense comparisons.
assert(report.original.sizuste.median < 8.7251 && report.original.sizuste.p95 < 135);
assert(report.dense.sizuste.median < 2.2 && report.dense.sizuste.p95 < 25);
assert(report.hourlyDense.sizuste.median < 3 && report.hourlyDense.sizuste.p95 < 35);
assert(report.freshDense.sizuste.median < 3 && report.freshDense.sizuste.p95 < 35);
let count = 0;
for (let k = 1220056; k < bytes.length; k += 31) {
	const id = bytes[k] & 127,
		center = bytes.readUInt32LE(k + 1) / 2;
	assert(bytes[k] & 128);
	assert(current.grid(center - 0.625, id).speed * current.grid(center + 0.625, id).speed < 0);
	for (const x of [-1.125, -0.875, -0.625, 0, 0.625, 0.875, 1.125]) {
		const t = center + x,
			a = t - 0.00001,
			b = t + 0.00001;
		const rate = wrap(current.grid(b, id).lon - current.grid(a, id).lon) / (b - a);
		assert(Math.abs(rate - current.grid(t, id).speed) < 1e-6, [id, t, rate].join(' '));
	}
	count++;
}
assert.equal(count, 3660);
