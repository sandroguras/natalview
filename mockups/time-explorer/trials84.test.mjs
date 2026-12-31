import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { study84 } from './study84.mjs';
import { inputs84, adapters84, summary84, curve84 } from './trials84.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const birth = 2451545;
const dates = ['2004-02-29', '2001-01-02', '2010-09-09', '2015-05-16', '2020-12-21'];
test('noon UTC event parsing rejects repeated, invalid and out-of-range dates', () => {
	const events = inputs84(dates, birth, birth + 10000);
	assert.equal(events[0], birth + 367);
	assert.equal(events[1], birth + 1520);
	for (const day of ['2004-02-29', '', '2000-01-01', '1999-01-01', '2002-02-29', '2050-01-01']) {
		assert.throws(() => inputs84([...dates, day], birth, birth + 10000), RangeError);
	}
});
test('recompute all observed offsets by signed aspects with independent Swiss calls', async () => {
	const events = inputs84(dates, birth, birth + 10000);
	const result = await study84({ birth, events, radius: 30, seed: 84, ...adapters84(sw, 51.5, 0) });
	assert.equal(result.rows.length, 61);
	for (const row of result.rows) {
		const axes = sw.houses_ex(birth + row.offset / 1440, 2, 51.5, 0, 'P').ascmc.slice(0, 2);
		let score = 0;
		events.forEach((t, i) => {
			let best = Infinity;
			for (let id = 4; id <= 9; id++) {
				const lon = sw.calc_ut(t, id, 258)[0];
				for (const a of axes)
					for (const angle of [0, 60, 90, 120, 180, 240, 270, 300]) {
						best = Math.min(best, Math.abs(((lon - a - angle + 900) % 360) - 180));
					}
			}
			assert.ok(Math.abs(row.contacts[i].orb - best) < 1e-8);
			score += (Math.max(0, 1 - best / 2) * 100) / events.length;
		});
		assert.ok(Math.abs(score - row.score) < 1e-8);
	}
	assert.equal(result.exceed, result.baseline.filter((v) => v >= result.rows[0].score - 1e-9).length);
	const csv = JSON.stringify(summary84(result, 30, 84));
	for (const day of [...dates, ...events]) assert.ok(!csv.includes(day));
	const plot = curve84(result.rows);
	assert.ok(plot.includes('L400.00'));
	assert.ok(!plot.includes('NaN'));
});
