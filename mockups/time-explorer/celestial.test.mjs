// Run with: node --test celestial.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { eclipseContacts, phases, solarReturn } from './celestial.mjs';

const EPOCH = 2451545;
const SECOND = 1 / 86400;
const YEAR = 365.25;
/** The gap between adjacent Julian day values near EPOCH, about 0.04 ms. */
const JD_STEP = 2 ** -31;
const wrap = (degrees) => ((degrees % 360) + 360) % 360;
const near = (actual, expected, tolerance = SECOND) =>
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

/** Constant speeds: the Moon gains 12 degrees a day, so a quarter takes 7.5 days. */
const steady = (jd, body) => {
	const speed = body === 0 ? 360 / YEAR : 360 / YEAR + 12;
	return { lon: wrap((jd - EPOCH) * speed), speed };
};

/** Uneven speeds, close to the real Sun and Moon. */
const uneven = (jd, body) => {
	const [base, rate, size, period] =
		body === 0 ? [280.46, 0.9856474, 1.915, 365.2596] : [218.32, 13.176396, 6.289, 27.55455];
	const turn = (2 * Math.PI) / period;
	const days = jd - EPOCH;
	return {
		lon: wrap(base + rate * days + size * Math.sin(turn * days)),
		speed: rate + size * turn * Math.cos(turn * days)
	};
};

test('phases includes both ends and matches the known times', () => {
	const found = phases(EPOCH, EPOCH + 30, steady);
	assert.deepEqual(
		found.map(({ angle }) => angle),
		[0, 90, 180, 270, 0]
	);
	found.forEach(({ jd }, i) => near(jd, EPOCH + i * 7.5));
	assert.ok(found[0].jd >= EPOCH && found[4].jd <= EPOCH + 30);
});

test('phases handles empty and single-moment intervals', () => {
	assert.deepEqual(phases(EPOCH + 1, EPOCH + 7, steady), []);
	assert.deepEqual(phases(EPOCH, EPOCH, steady), [{ jd: EPOCH, angle: 0 }]);
});

test('phases excludes events just outside the interval', () => {
	for (const gap of [JD_STEP, 5e-9]) {
		assert.deepEqual(phases(EPOCH + gap, EPOCH + gap, steady), []);
		assert.deepEqual(phases(EPOCH - gap, EPOCH - gap, steady), []);
		assert.deepEqual(phases(EPOCH + gap, EPOCH + 1, steady), []);
		assert.deepEqual(phases(EPOCH - 1, EPOCH - gap, steady), []);
		assert.deepEqual(phases(EPOCH - gap, EPOCH + gap, steady), [{ jd: EPOCH, angle: 0 }]);
	}
});

/** At small Julian days adjacent values are so close that the Sun and Moon barely move between them. */
const SMALL_JD = 32768;
const small = (jd, body) => {
	const speed = body === 0 ? 1 : 13;
	return { lon: (jd - SMALL_JD) * speed, speed };
};

test('phases keeps an exact phase on either end at small Julian days', () => {
	const newMoon = [{ jd: SMALL_JD, angle: 0 }];
	assert.deepEqual(phases(SMALL_JD, SMALL_JD, small), newMoon);
	assert.deepEqual(phases(SMALL_JD, SMALL_JD + 1, small), newMoon);
	assert.deepEqual(phases(SMALL_JD - 1, SMALL_JD, small), newMoon);
	assert.deepEqual(phases(SMALL_JD + 2 ** -37, SMALL_JD + 1, small), []);
	assert.deepEqual(phases(SMALL_JD - 1, SMALL_JD - 2 ** -38, small), []);
});

test('solarReturn finds a return one representable step away', () => {
	const step = 2 ** -37;
	assert.equal(solarReturn(SMALL_JD, step, small), SMALL_JD + step);
	near(solarReturn(SMALL_JD, 0, small), SMALL_JD + 360);
	near(solarReturn(SMALL_JD + step, step, small), SMALL_JD + 360);
	// Closer than the next representable time, which is then the answer.
	assert.equal(solarReturn(SMALL_JD, 1e-15, small), SMALL_JD + step);
});

test('phases is accurate to a second at uneven speeds over 400 days', () => {
	const found = phases(EPOCH, EPOCH + 400, uneven);
	assert.ok(found.length >= 53 && found.length <= 55);
	const elongation = (jd) => uneven(jd, 1).lon - uneven(jd, 0).lon;
	found.forEach(({ jd, angle }, i) => {
		assert.ok(wrap(elongation(jd - SECOND) - angle) > 359);
		assert.ok(wrap(elongation(jd + SECOND) - angle) < 1);
		if (i > 0) {
			assert.ok(jd > found[i - 1].jd);
			assert.equal(angle, (found[i - 1].angle + 90) % 360);
		}
	});
});

test('phases rejects invalid intervals and positions', () => {
	assert.throws(() => phases(EPOCH, EPOCH - 1, steady), RangeError);
	assert.throws(() => phases(EPOCH, EPOCH + 401, steady), RangeError);
	assert.throws(() => phases(NaN, EPOCH, steady), RangeError);
	assert.throws(() => phases(EPOCH, EPOCH + 1, () => ({ lon: NaN, speed: 0 })), RangeError);
});

test('solarReturn is strictly after the given time', () => {
	near(solarReturn(EPOCH - 1, 0, steady), EPOCH);
	near(solarReturn(EPOCH, 0, steady), EPOCH + YEAR);
	near(solarReturn(EPOCH + 1, 0, steady), EPOCH + YEAR);
	near(solarReturn(EPOCH + 1, 360, steady), EPOCH + YEAR);
});

test('solarReturn finds a return just after the given time', () => {
	for (const gap of [JD_STEP, 5e-9]) {
		assert.equal(solarReturn(EPOCH - gap, 0, steady), EPOCH);
		near(solarReturn(EPOCH + gap, 0, steady), EPOCH + YEAR);
	}
});

test('solarReturn advances a year when given its own result', () => {
	for (const natal of [0, 0.001, 123.456, 359.999]) {
		let previous = solarReturn(EPOCH, natal, uneven);
		for (let i = 0; i < 5; i++) {
			const next = solarReturn(previous, natal, uneven);
			assert.ok(next - previous > 365 && next - previous < 366);
			assert.ok(wrap(uneven(next - SECOND, 0).lon - natal) > 359);
			assert.ok(wrap(uneven(next + SECOND, 0).lon - natal) < 1);
			previous = next;
		}
	}
});

test('solarReturn throws when the Sun does not return', () => {
	assert.throws(() => solarReturn(EPOCH, 10, () => ({ lon: 0, speed: 0 })), RangeError);
	assert.throws(() => solarReturn(EPOCH, NaN, steady), RangeError);
});

test('eclipseContacts finds all three aspects across 0 degrees, closest first', () => {
	assert.deepEqual(eclipseContacts(359, [1, 90, 179.5, 268, 45]), [
		{ target: 2, angle: 180, orb: 0.5 },
		{ target: 1, angle: 90, orb: 1 },
		{ target: 3, angle: 90, orb: 1 },
		{ target: 0, angle: 0, orb: 2 }
	]);
});

test('eclipseContacts includes the orb limit and skips missing longitudes', () => {
	assert.deepEqual(
		eclipseContacts(10, [13, 13.01, null, undefined, NaN, 7]).map(({ target }) => target),
		[0, 5]
	);
	assert.deepEqual(eclipseContacts(10, [12], 1), []);
	assert.throws(() => eclipseContacts(10, [12], -1), RangeError);
	assert.throws(() => eclipseContacts(NaN, [12]), RangeError);
});

test('a phase exactly at the start needs no prior ephemeris', () => {
	const position = (jd, i) => {
		assert(jd >= 1 && jd <= 2);
		return { lon: 120 + (jd - 1) * (i ? 13 : 1) };
	};
	assert.deepEqual(phases(1, 2, position), [{ jd: 1, angle: 0 }]);
});
