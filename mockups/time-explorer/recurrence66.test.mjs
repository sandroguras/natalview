import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { return66, delta66, search66, compare66 } from './recurrence66.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const lon = (t, i) => sw.calc_ut(t, i, 4)[0];
const finish = (g) => {
	let r,
		last = 0;
	do {
		r = g.next();
		assert.ok(r.value.progress >= last);
		last = r.value.progress;
	} while (!r.done);
	return r.value;
};
test('signed differences cross Aries on the shorter arc', () => {
	assert.equal(delta66(1, 359), 2);
	assert.equal(delta66(359, 1), -2);
	assert.equal(compare66(Array(7).fill(0), [1, 359, 2, 358, 3, 357, 2], 1).mean, 2);
});
test('J2000 ranks the reference past, future and century matches independently', () => {
	const a = finish(search66(2451545, lon));
	for (const [group, date, score] of [
		['past', '1145-12-19', '9.3'],
		['future', '2853-12-18', '10.5'],
		['near', '2083-01-12', '19.5']
	]) {
		const rows = a[group];
		assert.equal(rows.length, 5);
		assert.equal(new Date((rows[0].jd - 2440587.5) * 86400000).toISOString().slice(0, 10), date);
		assert.equal(rows[0].mean.toFixed(1), score);
		rows.forEach((r, i) => {
			assert.ok(Math.abs(r.offsets[1]) < 1e-6);
			assert.ok(i === 0 || rows[i - 1].mean <= r.mean);
			assert.ok(Math.abs(2451545 - r.jd) >= 365.2425);
		});
	}
});
test('screening retains the same five results as independently bracketed lunar returns', () => {
	const birth = 2415487.25,
		first = birth - 8000,
		last = birth + 8000;
	const natal = Array.from({ length: 7 }, (_, i) => lon(birth, i));
	const all = [];
	for (let a = first; a < last; a += 5) {
		let l = a,
			h = Math.min(a + 5, last);
		const gap = (t) => delta66(lon(t, 1), natal[1]);
		if (gap(l) > 0 || gap(h) <= 0) continue;
		for (let i = 0; i < 28; i++) {
			const mid = (l + h) / 2;
			if (gap(mid) < 0) l = mid;
			else h = mid;
		}
		if (Math.abs(h - birth) > 365.2425)
			all.push(
				compare66(
					natal,
					natal.map((_, i) => lon(h, i)),
					h
				)
			);
	}
	const results = finish(search66(birth, lon, first, last));
	for (const side of ['past', 'future']) {
		const expected = all
			.filter((q) => (side === 'past' ? q.jd < birth : q.jd > birth))
			.sort((a, b) => a.mean - b.mean);
		results[side].forEach((q, i) => assert.ok(Math.abs(q.jd - expected[i].jd) < 1e-5));
	}
});
test('lunar solver follows a wrap and search respects the exclusive end', () => {
	const linear = (t) => (359 + 13 * t + 3600) % 360;
	assert.ok(Math.abs(return66(0, 1, linear) - 2 / 13) < 1e-8);
	const q = finish(search66(2451545, lon, 2451545, 2451550));
	assert.deepEqual(q.past, []);
	assert.deepEqual(q.future, []);
});
