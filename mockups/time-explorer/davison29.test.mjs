// davison29.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { davison29, compare29, REASONS } from './davison29.mjs';

const at = (lat, lng, birth = 2451545) => ({ birth, lat, lng });
const close = (actual, expected) =>
	assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not close to ${expected}`);

function success(result, lat, lng) {
	assert.equal(result.reason, '');
	close(result.lat, lat);
	close(result.lng, lng);
	assert.ok(result.lng >= -180 && result.lng < 180);
}

function unavailable(result, reason) {
	assert.deepEqual(result, { jd: 2451545, lat: null, lng: null, reason });
}

test('jd is the midpoint in time, with or without a location', () => {
	assert.equal(davison29(at(0, 0, 2451545), at(0, 10, 2451546)).jd, 2451545.5);
	assert.equal(davison29({ birth: 2440000 }, { birth: 2450000 }).jd, 2445000);
});

test('great circle matches known examples', () => {
	success(davison29(at(0, 0), at(0, 90)), 0, 45);
	success(davison29(at(60, 0), at(60, 90)), Math.atan(Math.sqrt(6)) * (180 / Math.PI), 45);
	success(davison29(at(12.5, 34.5), at(12.5, 34.5)), 12.5, 34.5);
});

test('mean mode averages latitude and shortest arc longitude', () => {
	success(davison29(at(60, 0), at(60, 90), 'mean'), 60, 45);
	success(davison29(at('10', ' 20.5 '), at('-30', '-10.5'), 'mean'), -10, 5);
});

test('both modes cross the date line', () => {
	for (const mode of ['great', 'mean']) {
		success(davison29(at(0, 170), at(0, -170), mode), 0, -180);
		success(davison29(at(0, 170), at(0, -160), mode), 0, -175);
		success(davison29(at(0, 160), at(0, -170), mode), 0, 175);
		success(davison29(at(0, 180), at(0, -180), mode), 0, -180);
	}
});

test('a pole works as a great circle endpoint but not in mean mode', () => {
	success(davison29(at(90, 123), at(40, 20)), 65, 20);
	success(davison29(at(-90, 0), at(-40, -70)), -65, -70);
	unavailable(davison29(at(90, 123), at(40, 20), 'mean'), REASONS.pole);
});

test('ambiguous midpoints return no location', () => {
	unavailable(davison29(at(0, 0), at(0, 180)), REASONS.antipodal);
	unavailable(davison29(at(30, 40), at(-30, -140)), REASONS.antipodal);
	unavailable(davison29(at(90, 0), at(-90, 0)), REASONS.antipodal);
	unavailable(davison29(at(80, 0), at(80, 180)), REASONS.pole);
	unavailable(davison29(at(90, 10), at(90, 50)), REASONS.pole);
	unavailable(davison29(at(10, -90), at(20, 90), 'mean'), REASONS.opposite);
});

test('missing and invalid locations are not invented', () => {
	for (const value of ['', '  ', null, undefined]) {
		unavailable(davison29(at(value, 10), at(0, 0)), REASONS.missing);
		unavailable(davison29(at(0, 0), at(10, value)), REASONS.missing);
	}
	for (const value of ['north', '12,5', '0x10', NaN, Infinity, true, 90.1, '-91']) {
		unavailable(davison29(at(value, 10), at(0, 0)), REASONS.invalid);
	}
	unavailable(davison29(at(0, 180.1), at(0, 0)), REASONS.invalid);
});

test('swapping the inputs gives an identical result', () => {
	const people = [
		at(41.7, 44.8, 2447000.25),
		at('-33.9', '151.2', 2449123.75),
		at(64.1, -21.9),
		at(-17.7, 178),
		at(90, 0),
		at(0, -180),
		at('', '')
	];
	for (const mode of ['great', 'mean']) {
		for (const a of people) {
			for (const b of people) assert.deepEqual(davison29(a, b, mode), davison29(b, a, mode));
		}
	}
});

test('invalid births and modes throw', () => {
	for (const birth of [undefined, null, NaN, Infinity, '2451545']) {
		assert.throws(() => davison29({ birth }, at(0, 0)), TypeError);
		assert.throws(() => davison29(at(0, 0), { birth }), TypeError);
	}
	assert.throws(() => davison29(null, at(0, 0)), TypeError);
	for (const mode of ['', 'GREAT', null]) {
		assert.throws(() => davison29(at(0, 0), at(0, 0), mode), RangeError);
	}
});

test('compare29 returns signed shortest shifts', () => {
	const a = [0, 350, 10, 0, 180, 0, 90, 0, 720, 45];
	const b = [0, 10, 350, 180, 0, 179, 45, 181, 5, 45];
	assert.deepEqual(compare29(a, b), [0, 20, -20, -180, -180, 179, -45, -179, 5, 0]);
	assert.deepEqual(compare29(b, a), [0, -20, 20, -180, -180, -179, 45, 179, -5, 0]);
});

test('compare29 rejects malformed input', () => {
	const valid = Array(10).fill(0);
	for (const bad of [null, [], Array(9).fill(0), Array(10), [...valid.slice(1), '5'], [...valid.slice(1), NaN]]) {
		assert.throws(() => compare29(bad, valid), TypeError);
		assert.throws(() => compare29(valid, bad), TypeError);
	}
});
