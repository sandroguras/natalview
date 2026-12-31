import { test } from 'node:test';
import assert from 'node:assert/strict';
import { footprint12, pass12, rank12, local12 } from './insights.mjs';
test('orb interval includes reversal and both passes', () => {
	const [a, b] = pass12(2, (t) => Math.abs(t * t - 4), 5);
	assert.ok(Math.abs(a + 3) < 1e-5 && Math.abs(b - 3) < 1e-5);
	assert.deepEqual(
		pass12(0, () => 0, 3),
		[null, null]
	);
});
test('exclude structural natal nodes and keep real transit', () => {
	const e = { planet: 12, target: 11, angle: 180, orb: 0 };
	const result = rank12([{ ...e, natal: true }, e, { ...e, planet: 6, target: 0, orb: 0.1 }], { 180: 3 });
	assert.deepEqual(
		result.map((q) => q.planet),
		[6, 12]
	);
});
test('later local eclipse cannot imply current visibility', () => {
	const sw = { sol_eclipse_when_loc: () => ({ tret: [100], attr: [0, 0, 0.4], retFlag: 16 }) };
	assert.equal(local12(sw, 100, '', ''), null);
	assert.equal(local12(sw, 10, 0, 0).visible, false);
	assert.equal(local12(sw, 100, 0, 0).coverage, 0.4);
});
test('penumbra crosses date line and closes', () => {
	const engine = {
		sol_eclipse_how: (t, flags, [a, b]) => ({
			retFlag:
				Math.cos(((a - 179) * Math.PI) / 180) * Math.cos((b * Math.PI) / 180) > Math.cos(Math.PI / 6) ? 16 : 0,
			attr: Array(7).fill(1)
		})
	};
	const pts = footprint12(engine, [1, 179, 0]);
	assert.ok(Math.abs(pts[0][1] - 30) < 0.2);
	assert.ok(Math.abs(pts[12][0] + 151) < 0.2);
	assert.deepEqual(pts[0], pts.at(-1));
});

test('angle ranking respects compact and extended target indices', () => {
	const contact = { target: 7, planet: 4, orb: 2, angle: 90 };
	const rows = rank12([{ ...contact, extended: true }, contact], { 90: 3 });
	assert.deepEqual(
		rows.map((e) => e.reasons.length),
		[1, 0]
	);
});
