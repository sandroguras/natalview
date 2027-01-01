import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dialLayout } from './dial.mjs';

const EPSILON = 1e-9;

function assertAngles(actual, expected) {
	assert.equal(actual.length, expected.length);
	actual.forEach((angle, i) => {
		const difference = Math.abs(angle - expected[i]);
		assert.ok(Math.min(difference, 360 - difference) < EPSILON, `index ${i}: ${angle} !== ${expected[i]}`);
	});
}

function assertSpaced(input, output, minGap) {
	assert.ok(output.every((angle) => angle >= 0 && angle < 360));
	const order = input.map((_, i) => i).sort((a, b) => input[a] - input[b] || a - b);
	let turn = 0;
	order.forEach((index, i) => {
		const next = order[(i + 1) % order.length];
		const gap = (output[next] - output[index] + 360) % 360;
		assert.ok(gap >= minGap - EPSILON, `gap ${gap} < ${minGap} for ${input}`);
		turn += gap;
	});
	// Exactly one turn means the cyclic order is unchanged.
	assert.ok(Math.abs(turn - 360) < 1e-6);
}

test('leaves isolated glyphs exactly in place, in input order', () => {
	const input = [300.1, 20.2, 60.3, 340.4, 100.5, 140.6, 180.7, 220.8, 260.9, 0];
	const before = [...input];
	assert.deepEqual(dialLayout(input, 10), input);
	assert.deepEqual(input, before);
});

test('normalizes angles outside one turn', () => {
	const input = [360, -324, 432, 108, 144, 180, 216, 252, 288, 324];
	assert.deepEqual(dialLayout(input, 20), [0, 36, 72, 108, 144, 180, 216, 252, 288, 324]);
});

test('spreads a pair across 0/360 and moves nothing else', () => {
	const rest = [40, 80, 120, 160, 200, 240, 280, 320];
	assertAngles(dialLayout([1, 359, ...rest], 10), [5, 355, ...rest]);
});

test('merges a neighbour pushed into by a crowded pair', () => {
	const rest = [0, 40, 150, 190, 230, 270, 310];
	assertAngles(dialLayout([108, 100, 101, ...rest], 6), [109, 97, 103, ...rest]);
});

test('spreads identical angles in input order', () => {
	assertAngles(dialLayout(Array(10).fill(0), 20), [270, 290, 310, 330, 350, 10, 30, 50, 70, 90]);
});

test('keeps identical angles together when minGap is 0', () => {
	assert.deepEqual(dialLayout(Array(10).fill(12.5), 0), Array(10).fill(12.5));
});

test('keeps the gap across the cut in the tightest case', () => {
	const input = [0, 0, 0, 60, 120, 180, 240, 300, 300, 300];
	const output = dialLayout(input, 20);
	assertAngles(output, [340, 0, 20, 60, 120, 180, 240, 280, 300, 320]);
	assertSpaced(input, output, 20);
});

test('keeps spacing and cyclic order for varied charts', () => {
	let seed = 1;
	const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
	for (let run = 0; run < 2000; run++) {
		const spread = run % 2 ? 360 : 60;
		const input = Array.from({ length: 10 }, () => (330 + Math.floor(random() * spread)) % 360);
		const minGap = 1 + random() * 19;
		assertSpaced(input, dialLayout(input, minGap), minGap);
	}
});

test('rejects invalid input', () => {
	assert.throws(() => dialLayout([1, 2], 5), RangeError);
	assert.throws(() => dialLayout([NaN, ...Array(9).fill(0)], 5), RangeError);
	assert.throws(() => dialLayout(Array(10).fill(0), 21), RangeError);
});
