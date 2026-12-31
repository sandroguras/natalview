import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { front57, parse57, traces57 } from './front57.mjs';
test('all permitted directions retain Livingston lead and bracket arbitrary sites', () => {
	for (let a = 0; a < 360; a++) {
		const { source, sites } = front57(a, { lat: a / 2 - 90, lon: a });
		assert.ok(Math.abs(Math.hypot(...source) - 1) < 1e-9);
		assert.ok(Math.abs(sites[0].delay - sites[1].delay - 6.9) < 1e-9);
		for (const p of sites)
			assert.ok(p.delay >= p.min - 1e-8 && p.delay <= p.max + 1e-8 && Math.abs(p.delay) <= 21.25);
	}
	assert.equal(front57(0).sites.length, 2);
});
test('filtered observations align after shifting and inverting Livingston', () => {
	const rows = parse57(readFileSync(new URL('strain57.csv', import.meta.url), 'utf8'));
	const raw = traces57(rows, 10, false),
		aligned = traces57(rows, 10, true);
	assert.equal(raw.length, 861);
	assert.equal(raw.reduce((a, b) => (Math.abs(a.h) > Math.abs(b.h) ? a : b)).t, 10);
	const agreement = (data) => data.filter((q) => Math.abs(q.t - 10) < 40).reduce((sum, q) => sum + q.h * q.l, 0);
	assert.ok(agreement(aligned) > agreement(raw) && agreement(aligned) > 10);
});
