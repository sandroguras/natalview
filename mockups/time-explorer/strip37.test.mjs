import { test } from 'node:test';
import assert from 'node:assert/strict';
import { angleSpan37, angleSeek37 } from './strip37.mjs';
test('pin keeps the local ruler independent of long timelines', () => {
	for (const span of [7, 365, 36525]) {
		assert.equal(angleSpan37(span, false), 0);
		const width = angleSpan37(span, true);
		assert.equal(width, 1.25);
		assert.equal(angleSeek37(2451545, width, 0.7), 2451545.25);
		assert.equal(angleSeek37(2451545, width, -1), 2451544.375);
		assert.equal(angleSeek37(2451545, width, 2), 2451545.625);
	}
});
test('short ranges stay aligned regardless of pin state', () => {
	for (const days of [1 / 24, 1, 1.25]) for (const pin of [true, false]) assert.equal(angleSpan37(days, pin), days);
});
