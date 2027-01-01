import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { parse61, lookback61, timeline61 } from './catalog61.mjs';
const rows = parse61(readFileSync(new URL('gwtc61.csv', import.meta.url), 'utf8'));
const start = Date.UTC(2000, 0, 1, 12),
	end = Date.UTC(2026, 0, 1);
test('GWTC catalog has unique chronological entries and explicit missing estimates', () => {
	assert.equal(new Set(rows.map((q) => q.name)).size, 492);
	assert.equal(rows.length, 492);
	for (const [i, q] of rows.entries()) {
		assert.ok(!i || rows[i - 1].ms < q.ms);
		assert.ok(q.hour >= 0 && q.hour < 24 && q.snr > 0);
		assert.ok(q.lookback === null || (q.lookback > 0 && q.lookback < 14));
		const stamp = new Date(q.ms).toISOString().replace(/[-:]/g, '').slice(2, 15).replace('T', '_');
		assert.equal(q.name.slice(2, 8), stamp.slice(0, 6));
		if (q.name.includes('_')) {
			const [, y, m, d, h, mm, s] = q.name.match(/^GW(\d\d)(\d\d)(\d\d)_(\d\d)(\d\d)(\d\d)$/);
			assert.ok(Math.abs(q.ms - Date.UTC(2000 + Number(y), m - 1, +d, +h, +mm, +s)) <= 1100);
		}
	}
	assert.equal(new Date(rows[0].ms).toISOString(), '2015-09-14T09:50:45.400Z');
});
test('birthday and present bound the observed history, including both endpoints', () => {
	const first = timeline61(rows, start, end, 'first');
	assert.equal(first.events.length, 11);
	assert.equal(first.birthHour, 12);
	assert.ok(first.events[0].age > 15 && first.events[0].age < 16);
	assert.equal(timeline61(rows, rows[0].ms, rows[1].ms).events.length, 2);
	assert.equal(timeline61(rows, rows[0].ms + 1, rows[1].ms - 1).events.length, 0);
	assert.equal(timeline61(rows, end, start).strongest, -1);
	assert.equal(timeline61(rows, Date.UTC(1960, 2, 3, 6), end).birthHour, 6);
});
test('filtering and rankings preserve missing redshift as unknown', () => {
	const all = timeline61(rows, start, end);
	assert.equal(timeline61(rows, start, end, 'known').events.length, 350);
	assert.equal(timeline61(rows, start, end, 'fourth').events.length, 402);
	assert.equal(all.events[all.strongest].snr, Math.max(...rows.map((q) => q.snr)));
	assert.equal(all.events[all.farthest].z, Math.max(...rows.map((q) => q.z)));
	const missing = rows.filter((q) => q.z === null);
	assert.equal(timeline61(missing, start, end).farthest, -1);
	assert.ok(timeline61(rows, start, end, 'all', 15).events.every((q) => q.snr >= 15));
});
test('analytic expansion time matches independent quadrature', () => {
	assert.equal(lookback61(null), null);
	assert.equal(lookback61(0), 0);
	for (const z of [0.1, 1, 3]) {
		let sum = 0;
		for (let i = 0; i < 10000; i++) {
			const a = 1 + (z * (i + 0.5)) / 10000;
			sum += 1 / (a * Math.sqrt(0.31 * a ** 3 + 0.69));
		}
		assert.ok(Math.abs(lookback61(z) - (((sum * z) / 10000) * 977.79222) / 67.7) < 1e-5);
	}
});
test('fourth-run release groups split the complete O4 list', () => {
	assert.deepEqual(
		['O4a', 'O4b', 'O4c'].map((run) => timeline61(rows, start, end, run).events.length),
		[140, 161, 101]
	);
});
