import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as primary from 'sizuste-ephemeris';
import Swiss from 'swisseph-wasm';
import { Model, names } from './model.mjs';
const model = new Model(
	readFileSync(process.argv.includes('--dense') ? '.cache/dense.bin' : '.cache/minor.bin'),
	primary
);
const swiss = new Swiss();
await swiss.initSwissEph();
// Fail if the WASM library silently substitutes a different ephemeris.
const original = swiss.SweModule.ccall;
swiss.SweModule.ccall = function (...args) {
	const result = original.apply(this, args);
	if (args[0] === 'swe_calc') assert.ok(result >= 0 && (result & 7) === 2);
	return result;
};
const reference = JSON.parse(readFileSync('.cache/common-natal-test.json'));
const ids = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 15, 17, 18, 19, 20];
const result = {};
for (const [range, rows] of Object.entries({
	modern: reference.filter((r) => model.use(r.jd)),
	extended: reference.filter((r) => !model.use(r.jd)),
	all: reference
})) {
	const stats = (values) => {
		assert.ok(values.length && values.every(Number.isFinite));
		values.sort((a, b) => a - b);
		return {
			n: values.length,
			median: values[Math.ceil(values.length / 2) - 1],
			p95: values[Math.ceil(0.95 * values.length) - 1],
			max: values.at(-1)
		};
	};
	result[range] = {};
	for (const engine of ['candidate', 'swiss']) {
		const errors = rows.map(({ jd, longitudes }) => {
			let ut = jd;
			for (let k = 0; k < 3; k++) ut += jd - model.julianTT(ut);
			assert.ok(Math.abs(jd - model.julianTT(ut)) < 1e-8);
			return ids.map((id, i) => {
				const actual =
					engine === 'swiss'
						? swiss.calc(jd, id, 258).longitude
						: model.bodyPosition(ut, names[id], 'tropical').lon;
				return Math.abs(((actual - longitudes[i] + 540) % 360) - 180) * 3600;
			});
		});
		result[range][engine] = {
			total: stats(errors.flat()),
			byBody: Object.fromEntries(ids.map((id, i) => [names[id], stats(errors.map((row) => row[i]))]))
		};
		console.log(range, engine, result[range][engine].total);
	}
}
writeFileSync(
	process.argv.includes('--dense') ? '.cache/accuracy-dense.json' : '.cache/accuracy6.json',
	JSON.stringify(result, null, 2)
);
