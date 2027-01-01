import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as primary from 'sizuste-ephemeris';
import Swiss from 'swisseph-wasm';
import { Model, names } from './model.mjs';
const phase12 = process.argv.includes('--phase12');
const phase9 = phase12 || process.argv.includes('--phase9');
const phase8 = phase9 || process.argv.includes('--phase8');
const version = phase12 ? 12 : phase9 ? 9 : phase8 ? 8 : 7;
const compact = phase8 || process.argv.includes('--compact');
const model = compact
	? new (await import(phase8 ? '../phase8/engine.mjs' : '../phase7/engine.mjs')).Compact(
			readFileSync('.cache/sky' + version + '.bin')
		)
	: new Model(readFileSync(process.argv.includes('--dense') ? '.cache/dense.bin' : '.cache/minor.bin'), primary);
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
const late = [];
if (compact) {
	for (let i = 0; i < 15; i++) {
		const data = JSON.parse(readFileSync('.cache/late7-' + i + '.json'));
		for (const [k, [jd, value]] of data.entries()) {
			late[k] ??= { jd, longitudes: [] };
			assert.equal(late[k].jd, jd);
			late[k].longitudes.push(value);
		}
	}
	assert(late.every((r) => r.longitudes.length === 15));
}
const modern = (r) => r.jd >= 2415020.5 && r.jd < 2488434.5;
const result = {};
for (const [range, rows] of Object.entries({
	modern: reference.filter(modern),
	extended: reference.filter((r) => !modern(r)),
	...(compact ? { late, common: reference } : {}),
	all: [...reference, ...late]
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
	compact
		? '.cache/accuracy' + version + '.json'
		: process.argv.includes('--dense')
			? '.cache/accuracy-dense.json'
			: '.cache/accuracy6.json',
	JSON.stringify(result, null, 2)
);
