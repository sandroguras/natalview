import { angleWindow20 } from './dock20.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('moving the ruler clips cached bands, joins split signs and isolates birthplaces and zodiacs', () => {
	let count = 0;
	const window = angleWindow20((start, end, angles) => {
		count++;
		return angles().map((sign) => [{ start, end, sign }]);
	});
	const center = 2461200.1;
	for (const span of [1.25, 1, 1 / 24]) {
		count = 0;
		const get = (t, key = 'a') => window(key, t, span, () => [1, 6]);
		get(center);
		const firstCount = count;
		const t = center + 0.0001;
		assert.deepEqual(
			get(t),
			[1, 6].map((sign) => [{ start: t - span / 2, end: t + span / 2, sign }])
		);
		assert.equal(count, firstCount);
		get(t, 'b');
		assert.ok(count > firstCount);
	}
});
