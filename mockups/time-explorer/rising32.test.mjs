import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { rising32, timeLabel32 } from './rising32.mjs';

test('rotation contains the selected instant, including exact Aries boundaries', () => {
	for (const t of [0, 0.1, 0.999999, 1]) {
		const rows = rising32(t, 0, (j) => (((360 * j) % 360) + 360) % 360);
		assert.equal(rows.length, 12);
		assert.ok(Math.abs(rows[0].at - Math.floor(t)) < 1e-8);
		assert.ok(rows.every((row) => Math.abs(row.minutes - 120) < 1e-4));
	}
	assert.equal(timeLabel32(119.9), '2h 00m');
});
test('unavailable or discontinuous angles have no fabricated durations', () => {
	for (const lat of [null, NaN, -70, 66.5])
		assert.equal(
			rising32(0, lat, () => 0),
			null
		);
	assert.equal(
		rising32(1, 20, () => NaN),
		null
	);
	assert.equal(
		rising32(1, 20, (t) => 360 - (t % 1) * 360),
		null
	);
});
test('Swiss ingresses bracket every sign and match the London J2000 reference', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	sw.set_sid_mode(1, 0, 0);
	for (const flags of [2, 65538])
		for (const lat of [51.50813645, -42, 66.4, -66.4, 0]) {
			const asc = (t) => sw.houses_ex(t, flags, lat, -0.128, 'E').ascmc[0];
			const rows = rising32(2451545, lat, asc);
			assert.ok(rows, String(lat));
			if (flags === 2 && lat === 51.50813645) assert.equal(Math.round(rows[0].minutes), 52);
			assert.ok(Math.abs(rows.reduce((sum, d) => sum + d.minutes, 0) - 1436.07) < 0.03);
			for (const r of rows) {
				assert.equal(Math.floor(asc(r.at + 1 / 86400) / 30), r.index);
				assert.equal(Math.floor(asc(r.at - 1 / 86400) / 30), (r.index + 11) % 12);
			}
		}
});
