import test from 'node:test';
import assert from 'node:assert/strict';
import { closestAngle17, offset17, trialRows17, trialPanel17 } from './rectification.mjs';
const sky = Array.from({ length: 10 }, (_, i) => ({ lon: i === 0 ? 359.75 : 100 }));
test('angular search handles the Aries boundary and filters by planet', () => {
	assert.deepEqual(closestAngle17(sky, [0, 40], 0), { i: 0, axis: 0, angle: 0, orb: 0.25 });
	assert.deepEqual(closestAngle17(sky, [0, 40], -1), { i: 1, axis: 1, angle: 60, orb: 0 });
});
test('trials keep original, include current minute, and clamp the two hour range', () => {
	for (const offset of [-120, -111, 0, 93, 120]) {
		const items = trialRows17(2451545, offset, sky, -1, (j) => [j % 360, 100]);
		const shifts = items.map((r) => r.minutes);
		assert.ok(shifts.includes(0) && shifts.includes(offset));
		assert.deepEqual(
			shifts,
			[...new Set(shifts)].sort((a, b) => a - b)
		);
		assert.ok(
			items.every((r) => Math.abs(r.minutes) <= 120 && Math.abs((r.jd - 2451545) * 1440 - r.minutes) < 1e-6)
		);
	}
	assert.equal(offset17(NaN), 0);
	assert.equal(offset17('32'), 0);
});
test('unknown location gives a clear message and no trial actions', () => {
	assert.match(trialPanel17({}), /birth location/);
	assert.doesNotMatch(trialPanel17({}), /button/);
});
