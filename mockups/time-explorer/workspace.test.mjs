import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clock15, rings15, nextChange15 } from './workspace.mjs';
test('return reference stays locked without borrowing the derived solar instant', () => {
	const p = { kind: 'Wheel', method: { value: 'Solar return' }, at: 200, fixed: 200, skyAt11: 100 };
	assert.deepEqual(clock15(p, 300), { label: 'Wheel · Locked reference', time: 200, local: true, readonly: false });
	assert.equal(clock15(p, 300, true).time, 300);
	assert.equal(clock15({ ...p, fixed: null }, 300).time, 300);
});
test('natal clock takes precedence over a previous lock', () => {
	const c = clock15({ kind: 'Positions', method: { value: 'Natal' }, at: 90, fixed: 200 }, 300);
	assert.equal(c.time, 90);
	assert.ok(c.readonly);
});
test('wheel rings preserve order and omit duplicates and unavailable houses', () => {
	assert.deepEqual(rings15(['houses', 'rulers', 'elements', 'rulers', 'bad'], false), ['rulers', 'elements']);
});
test('event jumps advance past an exact boundary and respect the search end', () => {
	assert.ok(Math.abs(nextChange15(2, 6, (x) => Math.floor(x / 2)) - 4) < 1e-7);
	assert.equal(
		nextChange15(2, 3, (x) => Math.floor(x / 2)),
		null
	);
	assert.ok(Math.abs(nextChange15(0, 2, (x) => x < 0.25) - 0.25) < 1e-7);
});
test('derived charts use a read-only birth clock even after switching from a locked pane', () => {
	const p = { kind: 'Wheel', method: { value: 'Draconic' }, derived21: true, at: 10, fixed: 20 };
	assert.deepEqual(clock15(p, 30), { time: 10, label: 'Wheel · Birth', local: true, readonly: true });
	assert.equal(clock15(p, 30, true).time, 30);
});
test('calendar wheel keeps the selected order without houses or inherited keys', () => {
	const layers = ['gates', 'numerology', 'chinese', 'hebrew', 'vedic'];
	assert.deepEqual(rings15([...layers, 'constructor', 'houses', 'vedic'], false), layers);
});
test('chart rings keep distinct valid slot letters in order without requiring houses', () => {
	assert.deepEqual(
		rings15(
			['slotA', 'slotC', 'slotC', 'progressed26', 'sky26', 'slotZ', 'slotAA', 'slot1', 'slotz', '__proto__'],
			false
		),
		['slotA', 'slotC', 'progressed26', 'sky26', 'slotZ']
	);
});
test('Davison clock displays the immutable midpoint until the shared timeline is selected', () => {
	const p = { kind: 'Wheel', method: { value: 'Davison' }, midpoint29: { jd: 10 }, at: 10, fixed: 20 };
	assert.deepEqual(clock15(p, 30), { label: 'Wheel · Midpoint', time: 10, local: true, readonly: true });
	assert.deepEqual(clock15(p, 30, true), { label: 'Shared timeline', time: 30, local: false, readonly: false });
});
