// How much of the station benchmark is reference error? Diagnostic only: nothing is fitted to a model.
// Longitudes in both fixtures are printed to 1e-7 degree. Rounding is the only noise simulated here.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { createModel } from '../phase10/model.mjs';
import { wrap } from '../phase8/patches.mjs';
import stations from '../phase7/stations.json' with { type: 'json' };
const ULP = 1e-7;
const TRIALS = 400;
const model = createModel(
	readFileSync('static/sky-1f2298541545e62a060c0e0c4e465e26f5b375b13481c93791efa3bb8f89518c.bin')
);
const swiss = new Swiss();
await swiss.initSwissEph();
let seed = 12;
function random() {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}
const sorted = (v) => [...v].sort((a, b) => a - b);
const quantile = (v, p) => sorted(v)[Math.ceil(p * v.length) - 1];
function median(v) {
	const s = sorted(v);
	return (s[Math.floor((s.length - 1) / 2)] + s[Math.floor(s.length / 2)]) / 2;
}
function stats(v) {
	const a = v.map(Math.abs);
	return { median: median(a), p95: quantile(a, 0.95), max: Math.max(...a) };
}
const band = (v) => [quantile(v, 0.025), median(v), quantile(v, 0.975)];
const rms = (v, freedom = v.length) => Math.sqrt(v.reduce((s, x) => s + x * x, 0) / freedom);
function root(f) {
	let a = -0.1,
		b = 0.1;
	const s = f(a);
	if (s * f(b) >= 0) return NaN;
	for (let i = 0; i < 40; i++) {
		const m = (a + b) / 2;
		if (f(m) * s > 0) a = m;
		else b = m;
	}
	return (a + b) * 43200;
}
// Linear map from samples to least-squares polynomial coefficients.
function projector(xs, degree) {
	const h = Math.max(...xs.map(Math.abs)),
		n = degree + 1;
	const rows = xs.map((x) => Array.from({ length: n }, (_, j) => (x / h) ** j));
	const a = Array.from({ length: n }, (_, i) => [
		...Array.from({ length: n }, (_, j) => rows.reduce((s, r) => s + r[i] * r[j], 0)),
		...rows.map((r) => r[i])
	]);
	for (let i = 0; i < n; i++) {
		const p = a[i][i];
		assert(Math.abs(p) > 1e-12);
		a[i] = a[i].map((x) => x / p);
		for (let j = 0; j < n; j++) {
			if (j === i) continue;
			const f = a[j][i];
			a[j] = a[j].map((x, k) => x - f * a[i][k]);
		}
	}
	const map = a.map((r, i) => r.slice(n).map((x) => x / h ** i));
	return (v) => map.map((r) => r.reduce((s, x, k) => s + x * v[k], 0));
}
const value = (c, x) => c.reduceRight((s, a) => s * x + a, 0);
const rate = (c, x) => c.reduceRight((s, a, i) => (i ? s * x + i * a : s), 0);
const time = (c) => root((x) => rate(c, x));
const X5 = [-0.1, -0.05, 0, 0.05, 0.1];
const X15 = Array.from({ length: 15 }, (_, i) => (i - 7) / 8);
const fit5 = projector(X5, 4);
const fit15 = projector(X15, 6);
const dense = JSON.parse(readFileSync('scripts/phase12/dense.json', 'utf8'));
let offGrid = 0;
const events = stations.map((s) => {
	const row = dense.find(([id, jd]) => id === s.id && jd === s.jd);
	assert(row);
	const five = X5.map((x) => x * (s.speed + x * (s.acceleration / 2 + x * (s.quadratic / 3 + (x * s.cubic) / 4))));
	for (const v of five) offGrid = Math.max(offGrid, Math.abs(v / ULP - Math.round(v / ULP)));
	const fifteen = row.slice(2).map((v) => wrap(v - row[9]));
	const c = fit15(fifteen);
	const residuals = fifteen.map((v, i) => v - value(c, X15[i]));
	return {
		id: s.id,
		acc: 2 * c[2],
		c,
		fifteen,
		old: time(fit5(five)),
		dense: time(c),
		model: root((x) => model.grid(s.jd + x, s.id).speed),
		swiss: root((x) => swiss.calc(s.jd + x, s.id, 258).longitudeSpeed),
		residual: rms(residuals, 8) / ULP
	};
});
assert.equal(events.length, 64);
const dither = (v) => v.map((x) => x + (random() - 0.5) * ULP);
function quantize(v) {
	const phase = random() * ULP;
	return v.map((x) => Math.round((x + phase) / ULP) * ULP);
}
const names = ['perfect', 'model', 'swiss'];
const empty = () => Object.fromEntries(names.map((n) => [n, []]));
const sims = { five: empty(), dense: empty(), ditheredDense: empty() };
const noise5 = events.map(() => []);
const noise15 = events.map(() => []);
for (let t = 0; t < TRIALS; t++) {
	// The dense polynomial stands in for truth. Epochs stay centred on Swiss as in the real fixture.
	const refs = {
		five: events.map((e) => time(fit5(quantize(X5.map((x) => value(e.c, x)))))),
		dense: events.map((e) => time(fit15(quantize(X15.map((x) => value(e.c, x)))))),
		ditheredDense: events.map((e) => time(fit15(dither(e.fifteen))))
	};
	events.forEach((e, i) => {
		noise5[i].push(refs.five[i] - e.dense);
		noise15[i].push(refs.dense[i] - e.dense);
	});
	for (const [key, ref] of Object.entries(refs))
		for (const n of names)
			sims[key][n].push(median(events.map((e, i) => Math.abs((n === 'perfect' ? e.dense : e[n]) - ref[i]))));
}
assert([...noise5, ...noise15].flat().every(Number.isFinite));
const share = (s) => s.swiss.filter((x, i) => x < s.model[i]).length / TRIALS;
const compare = (key) => ({
	model: stats(events.map((e) => e.model - e[key])),
	swiss: stats(events.map((e) => e.swiss - e[key]))
});
const variants = {};
for (const [degree, half] of [
	[4, 4],
	[4, 5],
	[6, 5],
	[5, 7],
	[6, 7],
	[7, 7],
	[8, 7]
]) {
	const fit = projector(X15.slice(7 - half, 8 + half), degree);
	const ref = events.map((e) => time(fit(e.fifteen.slice(7 - half, 8 + half))));
	variants['degree ' + degree + ', half window ' + half / 8 + ' d'] = {
		model: median(events.map((e, i) => Math.abs(e.model - ref[i]))),
		swiss: median(events.map((e, i) => Math.abs(e.swiss - ref[i])))
	};
}
const report = {
	offGridUlp: offGrid,
	observed: {
		five: compare('old'),
		dense: compare('dense'),
		oldMinusDense: stats(events.map((e) => e.old - e.dense))
	},
	simulatedMedian95: Object.fromEntries(
		Object.entries(sims).map(([k, v]) => [k, Object.fromEntries(names.map((n) => [n, band(v[n])]))])
	),
	swissWinsShare: { five: share(sims.five), dense: share(sims.ditheredDense) },
	variants
};
console.log(JSON.stringify(report, (_, v) => (typeof v === 'number' ? +v.toPrecision(4) : v), 1));
const round = (x) => +x.toPrecision(3);
console.table(
	[2, 3, 4, 5, 6, 7, 8, 9].map((id) => {
		const ix = events.flatMap((e, i) => (e.id === id ? [i] : []));
		const es = ix.map((i) => events[i]);
		const gap = (a, b) => round(median(es.map((e) => Math.abs(e[a] - e[b]))));
		return {
			id,
			acceleration: round(median(es.map((e) => Math.abs(e.acc)))),
			noise5: round(median(ix.map((i) => rms(noise5[i])))),
			noise15: round(median(ix.map((i) => rms(noise15[i])))),
			oldDense: gap('old', 'dense'),
			model5: gap('model', 'old'),
			swiss5: gap('swiss', 'old'),
			model15: gap('model', 'dense'),
			swiss15: gap('swiss', 'dense'),
			residualUlp: round(median(es.map((e) => e.residual)))
		};
	})
);
