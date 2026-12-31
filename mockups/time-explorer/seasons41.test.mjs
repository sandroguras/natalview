import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { catalog41, phase41, recurrence41 } from './seasons41.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const lo = 2378862,
	hi = 2596900;
const c = catalog41(sw, 2451545, lo, hi);
test('223 lunar months contain chronological solar and lunar events in their proper cells', () => {
	assert.ok(Math.abs(phase41(c.end) - phase41(c.start) - 223) < 1e-8);
	assert.equal(c.events.length, 80);
	for (const [i, q] of c.events.entries()) {
		assert.ok(!i || q.jd > c.events[i - 1].jd);
		assert.ok(q.slot >= 0 && q.slot < 223);
		assert.ok(q.lon >= 0 && q.lon < 360);
		assert.equal(q.slot, Math.floor(phase41(q.jd)) - c.base);
	}
});
test('same-series navigation checks both directions and differentiates solar and lunar members', () => {
	const events = c.events.filter((q) => Math.abs(q.jd - 2451545) < 55);
	assert.deepEqual(
		events.map((q) => [q.kind, q.lunar, q.series, q.member]),
		[
			['Total', true, 124, 48],
			['Partial', false, 150, 16]
		]
	);
	for (const e of events) {
		const next = recurrence41(sw, e, 1, lo, hi);
		assert.equal(next.series, e.series);
		assert.equal(next.member, e.member + 1);
		assert.equal(next.lunar, e.lunar);
		assert.ok(Math.abs(recurrence41(sw, next, -1, lo, hi).jd - e.jd) < 1e-5);
		assert.equal(recurrence41(sw, e, 1, lo, e.jd + 10), null);
		assert.equal(recurrence41(sw, { ...e, member: 1 }, 1, lo, hi), null);
	}
});
test('end windows stay within the supported interval', () => {
	for (const t of [lo, hi]) assert.ok(catalog41(sw, t, lo, hi).events.every((q) => q.jd >= lo && q.jd <= hi));
});
