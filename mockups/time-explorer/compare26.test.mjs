// compare26.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { contacts26, spread26 } from './compare26.mjs';

const near = (a, b) => Math.abs(((a - b + 540) % 360) - 180) < 1e-6;

function assertSpaced(display, gap) {
	const sorted = [...display].sort((a, b) => a - b);
	sorted.forEach((value, k) => {
		assert.ok(value >= 0 && value < 360);
		const next = k + 1 < sorted.length ? sorted[k + 1] : sorted[0] + 360;
		assert.ok(next - value >= gap - 1e-7, `gap ${next - value} is below ${gap}`);
	});
}

test('keeps input order and leaves uncongested points alone', () => {
	assert.deepEqual(spread26([300, 11, 200.25, 10, 100], 6), [300, 13.5, 200.25, 7.5, 100]);
	assert.deepEqual(spread26([-10, 370, 725], 5), [350, 10, 5]);
});

test('spreads ties in input order, including wrapped twins', () => {
	assert.deepEqual(spread26([10, 10, 10], 6), [4, 10, 16]);
	assert.deepEqual(spread26([360.1, 0.1], 4), [358.1, 2.1]);
});

test('spreads a cluster across the wrap', () => {
	assert.deepEqual(spread26([359, 1, 0], 5), [355, 5, 0]);
});

test('shares displacement when both sides of the seam are crowded', () => {
	assert.deepEqual(spread26([0, 0, 120, 240], 85), [317.5, 42.5, 127.5, 232.5]);
});

test('fits ten identical points into a completely full circle', () => {
	const display = spread26(Array(10).fill(0), 36);
	display.forEach((value, i) => assert.ok(near(value, 198 + 36 * i)));
	assertSpaced(display, 36);
});

test('holds spacing and rotates consistently for synthetic charts', () => {
	let seed = 26;
	const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
	for (let run = 0; run < 300; run++) {
		const width = 1 + random() * 359;
		const chart = Array.from({ length: 10 }, () => 340 + random() * width);
		const gap = random() * 36;
		const display = spread26(chart, gap);
		assertSpaced(display, gap);
		const rotated = spread26(
			chart.map((value) => value + 137),
			gap
		);
		rotated.forEach((value, i) => assert.ok(near(value, display[i] + 137)));
	}
});

test('handles empty and single charts without changing the input', () => {
	assert.deepEqual(spread26([], 5), []);
	assert.deepEqual(spread26([-1], 5), [359]);
	const input = Object.freeze([5, 5]);
	spread26(input, 2);
	assert.deepEqual(input, [5, 5]);
});

test('finds every major angle in both directions', () => {
	const found = contacts26([0], [0, 60, 90, 120, 180, 240, 270, 300], 0);
	assert.deepEqual(
		found.map(({ angle }) => angle),
		[0, 60, 90, 120, 180, 120, 90, 60]
	);
});

test('measures across the wrap with an inclusive orb', () => {
	assert.deepEqual(contacts26([359], [1], 2), [{ i: 0, j: 0, angle: 0, orb: 2 }]);
	assert.deepEqual(contacts26([359], [1], 1.9), []);
	assert.deepEqual(contacts26([350], [171], 1), [{ i: 0, j: 0, angle: 180, orb: 1 }]);
	assert.deepEqual(contacts26([0.1], [60.3], 0.2), [{ i: 0, j: 0, angle: 60, orb: 0.2 }]);
});

test('sorts by orb, then i, then j, and keeps overlapping aspects', () => {
	assert.deepEqual(contacts26([0, 10], [90, 100], 10), [
		{ i: 0, j: 0, angle: 90, orb: 0 },
		{ i: 1, j: 1, angle: 90, orb: 0 },
		{ i: 0, j: 1, angle: 90, orb: 10 },
		{ i: 1, j: 0, angle: 90, orb: 10 }
	]);
	assert.deepEqual(
		contacts26([0], [75], 15).map(({ angle }) => angle),
		[60, 90]
	);
	assert.deepEqual(contacts26([], [1], 5), []);
});

test('rejects invalid data', () => {
	for (const bad of [null, '10', [NaN], [Infinity], ['10'], Array(1)]) {
		assert.throws(() => spread26(bad, 5), TypeError);
		assert.throws(() => contacts26(bad, [0], 5), TypeError);
		assert.throws(() => contacts26([0], bad, 5), TypeError);
	}
	for (const limit of [undefined, NaN, '5']) {
		assert.throws(() => spread26([0], limit), TypeError);
		assert.throws(() => contacts26([0], [0], limit), TypeError);
	}
	assert.throws(() => spread26([0], -1), RangeError);
	assert.throws(() => contacts26([0], [0], -1), RangeError);
	assert.throws(() => spread26(Array(10).fill(0), 36.1), RangeError);
});
