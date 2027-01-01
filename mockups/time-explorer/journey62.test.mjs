import { test } from 'node:test';
import assert from 'node:assert/strict';
import { journey62, landmarks62 } from './journey62.mjs';
test('each stop uses the labelled size, with Earth as the comparison unit', () => {
	assert.equal(journey62(4).earths, 1);
	for (const [i, [, m]] of landmarks62.entries()) {
		assert.equal(journey62(i).metres, m);
		if (i > 0) assert.ok(m < journey62(i - 1).metres);
	}
});
test('half steps use the geometric mean even across the Earth to human jump', () => {
	for (let i = 0; i < 9; i++) {
		const mid = journey62(i + 0.5);
		assert.equal(mid.phase, 0.5);
		assert.ok(Math.abs(mid.metres ** 2 / (journey62(i).metres * journey62(i + 1).metres) - 1) < 1e-12);
	}
});
test('invalid saved zoom and both ends stay in range', () => {
	for (const x of [NaN, undefined, '5', -8]) assert.equal(journey62(x).zoom, 0);
	assert.equal(journey62(28).zoom, 9);
});
