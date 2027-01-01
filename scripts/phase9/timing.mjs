import { readFileSync, writeFileSync } from 'node:fs';
import Swiss from 'swisseph-wasm';
import assert from 'node:assert/strict';
import { Compact } from '../phase8/engine.mjs';
import { wrap } from '../phase8/patches.mjs';
const samples = JSON.parse(readFileSync('.cache/reference9.json'));
const sw = new Swiss();
await sw.initSwissEph();
const models = [8, 9].map((n) => new Compact(readFileSync('.cache/sky' + n + '.bin')));
function root(speed) {
	let a = -0.1,
		b = 0.1;
	const sign = speed(a);
	assert(sign * speed(b) < 0);
	for (let i = 0; i < 35; i++) {
		const m = (a + b) / 2;
		if (sign * speed(m) > 0) a = m;
		else b = m;
	}
	return (a + b) * 43200;
}
// Least squares on symmetric TT epochs, in days relative to the event estimate.
function fit(values) {
	const n = 7;
	const rows = values.map((v, i) => [
		...Array.from({ length: n }, (_, j) => ((i - (values.length - 1) / 2) / 8) ** j),
		wrap(v - values[0])
	]);
	const a = Array.from({ length: n }, (_, i) => rows[0].map((_, j) => rows.reduce((s, r) => s + r[i] * r[j], 0)));
	for (let i = 0; i < n; i++) {
		const p = a[i][i];
		assert(p > 1e-10);
		a[i] = a[i].map((x) => x / p);
		for (let j = 0; j < n; j++) if (j !== i) a[j] = a[j].map((x, k) => x - a[j][i] * a[i][k]);
	}
	return root((x) => a.slice(1).reduceRight((s, row, i) => s * x + (i + 1) * row[n], 0));
}
function stats(v) {
	const s = v.map(Math.abs).sort((a, b) => a - b);
	return {
		median: (s[s.length / 2 - 1] + s[s.length / 2]) / 2,
		p95: s[Math.ceil(s.length * 0.95) - 1],
		max: s.at(-1)
	};
}
assert.equal(samples.length, 192);
const results = samples.map(([id, jd, ...v], i) => {
	const ref = fit(v);
	const [phase8, phase9] = models.map((m) => root((x) => m.grid(jd + x, id).speed) - ref);
	return {
		id,
		first: i % 24 < 8,
		phase8,
		phase9,
		swiss: root((x) => sw.calc(jd + x, id, 258).longitudeSpeed) - ref,
		sensitivity: fit(v.slice(2, -2)) - ref
	};
});
const summary = {};
for (const [key, set] of Object.entries({
	all: results,
	original: results.filter((r) => r.first),
	additional: results.filter((r) => !r.first),
	inner: results.filter((r) => r.id < 4)
})) {
	summary[key] = Object.fromEntries(
		['phase8', 'phase9', 'swiss', 'sensitivity'].map((k) => [k, stats(set.map((r) => r[k]))])
	);
}
console.log(summary);
writeFileSync('.cache/timing9.json', JSON.stringify(summary, null, 2));
