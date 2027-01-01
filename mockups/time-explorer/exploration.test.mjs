import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clip13, split13, distance13, preview13, pan13, clusters13, dragYaw, studioDragSign } from './exploration.mjs';

test('dragging the foreground follows the pointer between Tunnel and Side', () => {
	assert.ok(dragYaw(42, 40) < 42);
	assert.ok(dragYaw(42, -40) > 42);
	assert.equal(dragYaw(42, 0), 42);
	assert.equal(dragYaw(42, 150), 0);
	assert.equal(dragYaw(42, -150), 85);
});

test('only studio views with an orbiting camera reverse the camera delta', () => {
	for (const mode of [4, 5, 6, 7]) assert.equal(studioDragSign(mode), -1);
	for (const mode of [0, 1, 2, 3, 8, 21, 28]) assert.equal(studioDragSign(mode), 1);
});

test('limb retains visible shadow and interpolates crossings', () => {
	const pts = clip13(
		[
			[-1, 0, -1],
			[1, 0, 1],
			[1, 1, 1],
			[-1, 1, -1]
		],
		2,
		0
	);
	assert.deepEqual(pts, [
		[0, 0, 0],
		[1, 0, 1],
		[1, 1, 1],
		[0, 1, 0]
	]);
	assert.deepEqual(clip13([[1, 2, -1]], 2, 0), []);
});
test('shadow straddling the antimeridian splits into two small pieces', () => {
	const pieces = split13([
		[179, 1],
		[-179, 1],
		[-179, -1],
		[179, -1]
	]);
	assert.equal(pieces.length, 2);
	assert.ok(pieces.flat().every(([x]) => Math.abs(x) >= 179 && Math.abs(x) <= 180));
	assert.ok(Math.abs(distance13(179, 0, -179, 0) - 222.39) < 0.1);
});
test('preview here emits no shared selection, independent planet lock wins', () => {
	const pane = {},
		contact = { planet: 8, target: 2 };
	assert.deepEqual(preview13(pane, contact, false), {});
	assert.equal(pane.localPin, contact);
	assert.equal(pane.localPlanet, 8);
	assert.deepEqual(preview13(pane, contact, true), {});
	assert.equal(preview13({}, contact, true).pin, contact);
	assert.deepEqual(preview13({}, undefined, false), {});
});
test('pan is normalized and bounded at each zoom', () => {
	assert.equal(pan13(0, 500, 300, 2), 0.5);
	assert.equal(pan13(0.4, -50, 250, 2), 0.2);
	assert.equal(pan13(0.25, 25, 300, 1), 0);
});
test('clusters use a fixed fortnight, without chaining isolated dates', () => {
	const events = [1, 15, 28, 29, 50].map((jd) => ({ jd }));
	assert.deepEqual(clusters13(events), [events.slice(0, 2), events.slice(2, 4)]);
});
