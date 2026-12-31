// derived21.test.mjs
// Run with: node --test derived21.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { compare21, derive21, methods21 } from './derived21.mjs';

const NATAL = [350, 10, 0, 180];

test('lists every method in order', () => {
	assert.deepEqual(
		[...methods21],
		[
			'Draconic',
			'Antiscia',
			'Contra-antiscia',
			'Harmonic 2',
			'Harmonic 3',
			'Harmonic 4',
			'Harmonic 5',
			'Harmonic 6',
			'Harmonic 7',
			'Harmonic 8',
			'Harmonic 9',
			'Harmonic 10',
			'Harmonic 11',
			'Harmonic 12'
		]
	);
});

test('transforms longitudes and wraps at 0 Aries', () => {
	assert.deepEqual(derive21('Draconic', NATAL, 20), [330, 350, 340, 160]);
	assert.deepEqual(derive21('Antiscia', NATAL), [190, 170, 180, 0]);
	assert.deepEqual(derive21('Contra-antiscia', NATAL), [10, 350, 0, 180]);
	assert.deepEqual(derive21('Harmonic 2', NATAL), [340, 20, 0, 0]);
	assert.deepEqual(derive21('Harmonic 12', NATAL), [240, 120, 0, 0]);
});

test('each harmonic multiplies by its own number', () => {
	for (let n = 2; n <= 12; n += 1) {
		assert.deepEqual(derive21(`Harmonic ${n}`, [1, 30]), [n, (30 * n) % 360]);
	}
});

test('output stays in range without negative zero', () => {
	const edges = [-0, 0, 360, -360, 720, -1e-20, 359.9999999999999, 1e308, -1e308];
	for (const method of methods21) {
		for (const lon of derive21(method, edges, 360)) {
			assert.ok(lon >= 0 && lon < 360, `${method}: ${lon}`);
			assert.ok(!Object.is(lon, -0), `${method} returned -0`);
		}
	}
});

test('offset is the signed shortest shift', () => {
	const { positions } = compare21('Contra-antiscia', [10, 350, 0], undefined, 0);
	assert.deepEqual(positions, [
		{ lon: 350, offset: -20 },
		{ lon: 10, offset: 20 },
		{ lon: 0, offset: 0 }
	]);
});

test('antipodal offset is always -180', () => {
	const contra = compare21('Contra-antiscia', [90, 270], undefined, 0);
	assert.deepEqual(
		contra.positions.map((p) => p.offset),
		[-180, -180]
	);
	const draconic = compare21('Draconic', [0, 0.3, 123.456], 180, 0);
	assert.deepEqual(
		draconic.positions.map((p) => p.offset),
		[-180, -180, -180]
	);
});

test('finds all five major angles, including self contacts', () => {
	const { contacts } = compare21('Draconic', [0, 60, 90, 120, 180], 0, 0);
	assert.deepEqual(
		contacts.filter((c) => c.i === 0),
		[0, 60, 90, 120, 180].map((angle, j) => ({ i: 0, j, angle, orb: 0 }))
	);
});

test('contacts cross 0 Aries and sort by orb, i, j', () => {
	assert.deepEqual(compare21('Draconic', [359, 1], 0, 2).contacts, [
		{ i: 0, j: 0, angle: 0, orb: 0 },
		{ i: 1, j: 1, angle: 0, orb: 0 },
		{ i: 0, j: 1, angle: 0, orb: 2 },
		{ i: 1, j: 0, angle: 0, orb: 2 }
	]);
});

test('orb limit is inclusive', () => {
	const natal = [0, 100];
	assert.deepEqual(compare21('Contra-antiscia', natal, undefined, 10).contacts, [
		{ i: 0, j: 0, angle: 0, orb: 0 },
		{ i: 0, j: 1, angle: 90, orb: 10 },
		{ i: 1, j: 0, angle: 90, orb: 10 }
	]);
	assert.equal(compare21('Contra-antiscia', natal, undefined, 9.99).contacts.length, 1);
	// 61.1 - 60 is slightly above 1.1 in floating point.
	const fractional = compare21('Draconic', [0, 61.1], 0, 1.1).contacts;
	assert.deepEqual(
		fractional.map((c) => c.orb),
		[0, 0, 1.1, 1.1]
	);
});

test('accepts empty input and does not mutate natal', () => {
	assert.deepEqual(compare21('Antiscia', [], undefined, 5), { positions: [], contacts: [] });
	const natal = Object.freeze([-10, 370]);
	assert.deepEqual(derive21('Harmonic 2', natal), [340, 20]);
	assert.deepEqual(natal, [-10, 370]);
});

test('rejects invalid input', () => {
	for (const method of ['Harmonic 1', 'Harmonic 13', 'draconic', '', undefined]) {
		assert.throws(() => derive21(method, [0], 0), RangeError);
	}
	for (const natal of [null, '10', { 0: 1 }, [NaN], [Infinity], ['10'], new Array(1)]) {
		assert.throws(() => derive21('Antiscia', natal), TypeError);
	}
	for (const node of [undefined, null, NaN, Infinity, '20']) {
		assert.throws(() => derive21('Draconic', [0], node), TypeError);
		assert.doesNotThrow(() => derive21('Antiscia', [0], node));
	}
	for (const orb of [undefined, null, NaN, Infinity, '1']) {
		assert.throws(() => compare21('Antiscia', [0], undefined, orb), TypeError);
	}
	for (const orb of [-0.1, 10.1]) {
		assert.throws(() => compare21('Antiscia', [0], undefined, orb), RangeError);
	}
});
