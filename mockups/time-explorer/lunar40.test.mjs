import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { lunar40, nearest40, circumstances40 } from './lunar40.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const near = (t) => nearest40(sw, t, 2378862, 2596900);
test('J2000 phase uses lunar latitude and Earth–Moon distance', () => {
	const v = lunar40(sw, 2451545);
	assert.equal(v.stage, 'Waning crescent');
	assert.equal(v.km, 402417);
	assert.ok(Math.abs(v.lit - 0.230087) < 0.00001);
	assert.ok(Math.sin(v.pa) > 0);
});
test('nearest eclipse and global contacts at the January 2000 total eclipse', () => {
	const e = near(2451545);
	assert.ok(Math.abs(e.mid - 2451564.696873) < 1e-5);
	const c = circumstances40(sw, e, [0, 51, 0]);
	assert.equal(c.minutes, 77);
	assert.equal(c.kind, 'Total');
	assert.ok(c.contacts.every((q) => q.alt > 0));
	assert.equal(near(e.before).after.toFixed(5), e.mid.toFixed(5));
	assert.equal(near(e.after).before.toFixed(5), e.mid.toFixed(5));
});
test('contact geometry matches the lunar limb for all shadow types', () => {
	for (const [jd, kind, count] of [
		[2451564, 'Total', 7],
		[2452096, 'Partial', 5],
		[2452274, 'Penumbral', 3]
	]) {
		const c = circumstances40(sw, near(jd), null);
		assert.equal(c.contacts.length, count);
		assert.equal(c.kind, kind);
		assert.ok(c.umbra > 1 && c.umbra < c.penumbra);
		let last = 0;
		for (const e of c.contacts) {
			assert.ok(e.jd > last);
			last = e.jd;
			assert.equal(e.alt, undefined);
			if (e.label === 'Max') continue;
			const radius = e.label.startsWith('P') ? c.penumbra : c.umbra;
			const expected = radius + (['U2', 'U3'].includes(e.label) ? -1 : 1);
			assert.ok(Math.abs(Math.hypot(e.x, e.y) - expected) < 0.04);
		}
	}
});
