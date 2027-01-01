import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { strip67, chord67, tracks67 } from './strip67.mjs';
test('ordered and reversed chords map to the same point including opposition', () => {
	for (let i = 0; i < 360; i += 5) for (let j = 0; j < 360; j += 5) assert.deepEqual(chord67(i, j), chord67(j, i));
	assert.equal(chord67(20, 200).v, 0);
});
test('crossing the seam flips width, and the rim wraps twice', () => {
	const a = chord67(170, 189.999),
		b = chord67(170, 190.001);
	assert.ok(a.u > 359 && b.u < 1 && Math.abs(a.v + b.v) < 0.0001);
	assert.equal(chord67(190, 190).v, -1);
	assert.equal(chord67(10, 10).v, 1);
	assert.equal(chord67(359, 1).separation, 2);
});
test('a five degree orb includes exact boundary and all ten planets give 45 unique chords', () => {
	const x = strip67([0, 65, 114.9, 90, 180, 359, 300, 27, 241, 99]);
	assert.equal(x.points.length, 45);
	assert.equal(new Set(x.points.map((p) => p.a + ':' + p.b)).size, 45);
	assert.equal(x.points[0].active, true);
	assert.equal(x.points[1].active, false);
	assert.equal(x.points[2].aspect, 'Square');
	assert.equal(x.points[3].aspect, 'Opposition');
	assert.equal(x.points[4].aspect, 'Conjunction');
});
test('sample chart has ten close pairs, led by the Sun–Saturn trine', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const a = strip67(Array.from({ length: 10 }, (_, i) => sw.calc_ut(2451545, i, 2)[0]));
	assert.equal(a.count, 10);
	const q = a.points[a.ranking[0]];
	assert.deepEqual([q.a, q.b, q.aspect], [0, 6, 'Trine']);
	assert.ok(q.gap < 0.03);
});
test('track summaries count only the filtered planets and preserve the closest pair', () => {
	const model = strip67([0, 4, 60, 90, 120, 180, 300, 310, 280, 160]);
	const subset = model.ranking.filter((i) => model.points[i].a === 0);
	const tracks = tracks67(model, subset);
	assert.deepEqual(
		tracks.map((q) => q.count),
		[1, 2, 1, 1, 1]
	);
	assert.equal(model.points[tracks[1].closest].gap, 0);
	assert.equal(tracks67(model, [])[0].closest, undefined);
});
