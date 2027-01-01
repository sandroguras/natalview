import { sample } from './reference.mjs';
import { Compact } from '../phase8/engine.mjs';
import { lahiri } from '../phase6/houses.mjs';
import { wrap } from '../phase8/patches.mjs';
import { AstroTime, e_tilt } from 'astronomy-engine';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
const sw = new Swiss();
await sw.initSwissEph();
const model = new Compact(readFileSync('.cache/sky9.bin'));
const anchor = 2451545;
const centers = [
	'2028-07-21T08',
	'2028-09-24T18',
	'2029-04-01T21',
	'2028-07-29T19',
	'2028-09-16T04',
	'2029-04-05T09'
].map((s) => Date.parse(s + ':00:00Z') / 86400000 + 2440587.5);
const list = [anchor, ...centers.flatMap((t) => [-2, -1, 0, 1, 2].map((i) => t + i / 16))]
	.map((t) => +model.julianTT(t).toFixed(8))
	.sort((a, b) => a - b);
const rows = await sample(6, list, '.cache/saturn9.json');
const results = [];
for (const [i, center] of centers.entries()) {
	const zodiac = i < 3 ? 'tropical' : 'sidereal-lahiri';
	// Isolate the longitude source by sharing the TT conversion and sidereal convention.
	function shift(tt) {
		const t = AstroTime.FromTerrestrialTime(tt - anchor);
		return i < 3 ? 0 : lahiri(t.tt / 36525) + e_tilt(t).dpsi / 3600;
	}
	const points = rows.filter(([t]) => Math.abs(t - center) < 0.15);
	assert.equal(points.length, 5);
	function crossing(fn) {
		let a = center - 0.08,
			b = center + 0.08;
		const sign = fn(a);
		assert(sign * fn(b) < 0);
		for (let k = 0; k < 32; k++) {
			const mid = (a + b) / 2;
			if (fn(mid) * sign > 0) a = mid;
			else b = mid;
		}
		return (a + b) / 2;
	}
	const reference = crossing((jd) => {
		const t = model.julianTT(jd);
		const value = points.reduce(
			(s, [x, y]) =>
				s + wrap(y - rows[0][1]) * points.reduce((w, [u]) => (x === u ? w : (w * (t - u)) / (x - u)), 1),
			0
		);
		return value - shift(t) + shift(rows[0][0]);
	});
	const swiss = (jd) => {
		const t = model.julianTT(jd);
		return sw.calc(t, 6, 258).longitude - shift(t);
	};
	const candidate = (jd) => model.bodyPosition(jd, 'saturn', zodiac).lon;
	const error = (fn) => (crossing((jd) => wrap(fn(jd) - fn(anchor))) - reference) * 86400;
	results.push({ zodiac, phase9: error(candidate), swiss: error(swiss) });
}
console.table(results);
writeFileSync('.cache/returns9.json', JSON.stringify(results, null, 2));
