import test from 'node:test';
import assert from 'node:assert/strict';
import { splitPresets, splitStep } from './split88.mjs';

test('arrow keys move 3 points along their own axis', () => {
	assert.equal(splitStep('x', 'ArrowLeft', 50), 47);
	assert.equal(splitStep('x', 'ArrowRight', 50), 53);
	assert.equal(splitStep('y', 'ArrowUp', 50), 47);
	assert.equal(splitStep('y', 'ArrowDown', 50), 53);
});

test('Home and End jump to the limits on both axes', () => {
	for (const axis of ['x', 'y']) {
		assert.equal(splitStep(axis, 'Home', 50), 30);
		assert.equal(splitStep(axis, 'End', 50), 70);
	}
});

test('steps clamp to 30 and 70', () => {
	assert.equal(splitStep('x', 'ArrowLeft', 31), 30);
	assert.equal(splitStep('x', 'ArrowRight', 69), 70);
	assert.equal(splitStep('y', 'ArrowUp', 30), 30);
	assert.equal(splitStep('y', 'ArrowDown', 70), 70);
});

test('unhandled input returns null', () => {
	assert.equal(splitStep('x', 'ArrowUp', 50), null);
	assert.equal(splitStep('y', 'ArrowRight', 50), null);
	assert.equal(splitStep('x', 'Enter', 50), null);
	assert.equal(splitStep('x', 'toString', 50), null);
	assert.equal(splitStep('z', 'Home', 50), null);
	assert.equal(splitStep('x', 'ArrowLeft', NaN), null);
});

test('two panes offer width presets only', () => {
	assert.deepEqual(splitPresets(2), [
		{ label: 'Equal', x: 50, y: 50 },
		{ label: 'Left wider', x: 67, y: 50 },
		{ label: 'Right wider', x: 33, y: 50 }
	]);
});

test('three and four panes add height presets', () => {
	for (const count of [3, 4]) {
		assert.deepEqual(splitPresets(count), [
			...splitPresets(2),
			{ label: 'Top taller', x: 50, y: 67 },
			{ label: 'Bottom taller', x: 50, y: 33 }
		]);
	}
});

test('unsupported counts return no presets', () => {
	for (const count of [0, 1, 5, undefined]) {
		assert.deepEqual(splitPresets(count), []);
	}
});

test('each call returns fresh presets', () => {
	splitPresets(2)[0].x = 99;
	assert.equal(splitPresets(2)[0].x, 50);
});
