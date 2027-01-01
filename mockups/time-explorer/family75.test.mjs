import test from 'node:test';
import assert from 'node:assert/strict';
import { family75, patterns75 } from './family75.mjs';
const sw = { calc_ut: (t, i) => [(t - 2451545 + i * 30 + 360) % 360] };
const charts = Array.from('ABCD', (letter, i) => ({ birth: 2451545 + i, letter }));
const colors = Array.from('0123456789');
test('no comparisons against a missing record or the same slot', () => {
	const people = family75(sw, charts, 1, [1, 5, 0]);
	assert.deepEqual(
		people.map((q) => q.letter),
		['B', '', '', 'A']
	);
	assert.equal(patterns75(people, 3, 'same', -1, colors).links.length, 10);
	assert.equal(patterns75(family75(sw, charts, 0), 3, 'aspects', -1, colors).links.length, 0);
});
test('four shared placements produce all six unordered connections per planet', () => {
	const people = family75(sw, charts, 0, [1, 2, 3]);
	const out = patterns75(people, 1, 'same', -1, colors);
	assert.equal(out.links.length, 60);
	assert.equal(out.repeats.length, 10);
	assert.deepEqual(out.repeats[0].members, [0, 1, 2, 3]);
	assert.equal(patterns75(people, 3, 'same', 0, colors).links.length, 6);
});
test('aspect boundaries cross Aries zero but shared placements do not', () => {
	const people = family75(sw, charts, 0, [1]);
	people[0].lons[0] = 359;
	const run = (orb, mode) => patterns75(people, orb, mode, 0, colors).links;
	assert.equal(run(3, 'same').length, 0);
	assert.ok(run(2, 'aspects').some((l) => l.i === 0 && l.j === 0 && l.angle === 0 && l.delta === 2));
	assert.ok(run(1, 'aspects').every((l) => (l.i === 0 || l.j === 0) && l.delta <= 1));
});
