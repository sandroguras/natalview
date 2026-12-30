// Run with: node --test techniques.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { arc9, midpoint9, progressed9, return9 } from './techniques.mjs';

const EPOCH = 2451545;
const SECOND = 1 / 86400;
const YEAR = 365.2422;
const wrap = (degrees) => ((degrees % 360) + 360) % 360;
const near = (actual, expected, tolerance = SECOND) =>
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

/** A constant speed, with the Sun at 0 degrees at EPOCH. */
const steady = (jd, body) => {
	assert.equal(body, 0);
	const speed = 360 / YEAR;
	return { lon: wrap((jd - EPOCH) * speed), speed };
};

/** An uneven speed, close to the real Sun. */
const uneven = (jd, body) => {
	assert.equal(body, 0);
	const turn = (2 * Math.PI) / 365.2596;
	const days = jd - EPOCH;
	return {
		lon: wrap(280.46 + 0.9856474 * days + 1.915 * Math.sin(turn * days)),
		speed: 0.9856474 + 1.915 * turn * Math.cos(turn * days)
	};
};

test('midpoint9 takes the shorter arc in either order', () => {
	for (const [a, b, expected] of [
		[10, 50, 30],
		[350, 20, 5],
		[340, 10, 355],
		[359, 1, 0],
		[0, 181, 270.5],
		[0, 179, 89.5],
		[77, 77, 77],
		[-10, 380, 5]
	]) {
		near(midpoint9(a, b), expected, 1e-9);
		assert.equal(midpoint9(a, b), midpoint9(b, a));
	}
});

test('midpoint9 gives one answer for opposite points', () => {
	for (const [a, b, expected] of [
		[0, 180, 90],
		[90, 270, 180],
		[350, 170, 260],
		[10.1, 190.1, 100.1],
		[33.3, 213.3, 123.3]
	]) {
		near(midpoint9(a, b), expected, 1e-9);
		assert.equal(midpoint9(a, b), midpoint9(b, a));
	}
});

test('midpoint9 takes the shorter arc just either side of an opposition', () => {
	for (const offset of [1e-12, 5e-10, 1e-6]) {
		for (const [a, b, expected] of [
			[0, 180 + offset, 270],
			[0, 180 - offset, 90],
			[90, 270 + offset, 0],
			[90, 270 - offset, 180]
		]) {
			// Compared around the circle, because an answer near 0 can also be just under 360.
			near(wrap(midpoint9(a, b) - expected + 180), 180, offset);
			assert.equal(midpoint9(a, b), midpoint9(b, a));
		}
	}
	near(midpoint9(0, 180.0000000005), 270.00000000025, 1e-12);
});

test('progressed9 moves a day for each year, in both directions', () => {
	assert.equal(progressed9(EPOCH, EPOCH), EPOCH);
	near(progressed9(EPOCH, EPOCH + 30 * YEAR), EPOCH + 30, 1e-8);
	near(progressed9(EPOCH, EPOCH - 2 * YEAR), EPOCH - 2, 1e-8);
});

test('arc9 is the progressed Sun minus the natal Sun, across 0 degrees', () => {
	const arc = 30 * (360 / YEAR);
	for (const birth of [EPOCH, EPOCH - 10, EPOCH + 100.25]) {
		assert.equal(arc9(birth, birth, steady), 0);
		near(arc9(birth, birth + 30 * YEAR, steady), arc, 1e-7);
		near(arc9(birth, birth - 30 * YEAR, steady), 360 - arc, 1e-7);
	}
	const expected = wrap(uneven(EPOCH + 40, 0).lon - uneven(EPOCH, 0).lon);
	near(arc9(EPOCH, EPOCH + 40 * YEAR, uneven), expected, 1e-7);
});

test('return9 finds the latest return at a constant speed, before and after birth', () => {
	for (const birth of [EPOCH, EPOCH - 0.001, EPOCH + 0.001, EPOCH + 200.4]) {
		for (const years of [-3, -1, 0, 1, 2, 40]) {
			const expected = birth + years * YEAR;
			for (const days of [0, SECOND, 1, 180, 365]) {
				const at = expected + days;
				const found = return9(birth, at, steady);
				near(found, expected);
				assert.ok(found <= at);
			}
		}
	}
});

test('return9 includes a return exactly at the given time', () => {
	for (const birth of [EPOCH, EPOCH + 79.3, EPOCH + 250.7]) {
		assert.equal(return9(birth, birth, uneven), birth);
		assert.equal(return9(birth, birth + 100, uneven), birth);
		for (const days of [-800, 500, 9000]) {
			const found = return9(birth, birth + days, uneven);
			assert.equal(return9(birth, found, uneven), found);
			const previous = return9(birth, found - SECOND, uneven);
			assert.ok(found - previous > 365 && found - previous < 366);
		}
	}
});

test('return9 gives the previous return one Julian day step before a return', () => {
	const step = 2 ** -31;
	assert.equal(EPOCH - step + step, EPOCH);
	assert.notEqual(EPOCH - step, EPOCH);
	near(return9(EPOCH, EPOCH - step, steady), EPOCH - YEAR, 1e-8);
	assert.equal(return9(EPOCH, EPOCH, steady), EPOCH);
	assert.equal(return9(EPOCH, EPOCH + step, steady), EPOCH);
	for (const position of [steady, uneven]) {
		for (const birth of [EPOCH, EPOCH + 79.3, EPOCH + 250.7]) {
			for (const days of [-800, 1, 500, 9000]) {
				const found = return9(birth, birth + days, position);
				assert.equal(return9(birth, found, position), found);
				const previous = return9(birth, found - step, position);
				assert.ok(found - previous > 365 && found - previous < 366);
			}
		}
	}
});

test('return9 is accurate to a second at uneven speeds all year', () => {
	for (const birth of [EPOCH, EPOCH + 79.3, EPOCH + 250.7]) {
		const natal = uneven(birth, 0).lon;
		for (let days = -1000; days <= 1000; days += 7.3) {
			const at = birth + days;
			const found = return9(birth, at, uneven);
			assert.ok(found <= at && at - found < 366);
			assert.ok(wrap(uneven(found - SECOND, 0).lon - natal) > 359);
			assert.ok(wrap(uneven(found + SECOND, 0).lon - natal) < 1);
		}
	}
});

test('invalid numbers and a Sun that never returns are rejected', () => {
	assert.throws(() => midpoint9(NaN, 1), RangeError);
	assert.throws(() => midpoint9(1, undefined), RangeError);
	assert.throws(() => progressed9(NaN, EPOCH), RangeError);
	assert.throws(() => arc9(EPOCH, Infinity, steady), RangeError);
	assert.throws(() => return9(EPOCH, NaN, steady), RangeError);
	assert.throws(() => return9(EPOCH, EPOCH + 1, () => ({ lon: NaN, speed: 0 })), RangeError);
	const stuck = (jd) => ({ lon: jd === EPOCH ? 0 : 10, speed: 0 });
	assert.throws(() => return9(EPOCH, EPOCH + 50, stuck), RangeError);
});

test('does not round an upcoming return into the current year', () => {
	assert.equal(return9(EPOCH, EPOCH + YEAR - 2 ** -31, steady), EPOCH);
});
test('resolves a distinct near-opposite pair', () => {
	near(midpoint9(0, 180.0000000000001), 270, 1e-12);
});
