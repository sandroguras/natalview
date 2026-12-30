// Run with: node --test mockups/time-explorer/encounters.test.mjs
// Every ephemeris here is synthetic, with events known in closed form.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { cycles, encounters } from './encounters.mjs';

const T0 = 2451545;
const MINUTE = 1 / 1440;
const norm = (x) => ((x % 360) + 360) % 360;
const near = (actual, expected, tolerance) =>
	assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

/** Coplanar circular orbits, lined up on the same side of the Sun at T0. */
const orbits = (radius, period) => (jd) => {
	const planet = (2 * Math.PI * (jd - T0)) / period;
	const earth = (2 * Math.PI * (jd - T0)) / 365.25;
	return [radius * Math.cos(planet) - Math.cos(earth), radius * Math.sin(planet) - Math.sin(earth), 0];
};
const synodic = (period) => 1 / Math.abs(1 / period - 1 / 365.25);
/** A planet on the z axis at a chosen distance. */
const along = (distance) => (jd) => [0, 0, distance(jd - T0)];

describe('encounters', () => {
	for (const [name, planet, radius, period] of [
		['Mercury', 2, 0.387, 87.97],
		['Mars', 4, 1.524, 686.98],
		['Pluto', 9, 39.5, 90560]
	]) {
		test(`finds every closest approach of ${name} in a century, to the minute`, () => {
			const cycle = synodic(period);
			const start = T0 + 10;
			const end = start + 36525;
			const found = encounters(start, end, planet, orbits(radius, period));
			assert.equal(found.length, Math.floor((end - T0) / cycle));
			found.forEach(({ jd, au }, k) => {
				near(jd, T0 + (k + 1) * cycle, MINUTE);
				near(au, Math.abs(radius - 1), 1e-8);
			});
		});
	}

	test('finds a minimum wherever it falls between samples', () => {
		for (const planet of [2, 9]) {
			for (let c = 20; c < 29; c += 0.37) {
				const bowl = along((t) => 1 + 1e-4 * (t - c) ** 2);
				const found = encounters(T0, T0 + 60, planet, bowl);
				assert.equal(found.length, 1);
				near(found[0].jd, T0 + c, MINUTE);
			}
		}
	});

	test('includes minima on both ends and none just outside', () => {
		const cycle = synodic(686.98);
		const mars = orbits(1.524, 686.98);
		assert.equal(encounters(T0, T0 + cycle, 4, mars).length, 2);
		assert.equal(encounters(T0, T0, 4, mars).length, 1);
		assert.deepEqual(encounters(T0 + 0.01, T0 + cycle - 0.01, 4, mars), []);
	});

	test('does not take an end of the interval for a minimum', () => {
		const receding = along((t) => 5 + 0.01 * t);
		const approaching = along((t) => 5 - 0.01 * t);
		assert.deepEqual(encounters(T0, T0 + 100, 5, receding), []);
		assert.deepEqual(encounters(T0, T0 + 100, 5, approaching), []);
	});

	test('ignores constant distances and flat minima', () => {
		const constant = along(() => 1);
		assert.deepEqual(encounters(T0, T0 + 100, 3, constant), []);
		for (const half of [0.0005, 0.005, 0.02, 1, 20]) {
			const flat = along((t) => 1 + Math.max(0, Math.abs(t - 50) - half));
			assert.deepEqual(encounters(T0, T0 + 100, 3, flat), []);
		}
	});

	test('passes the planet on and stays within a step of the interval', () => {
		const seen = [];
		encounters(T0, T0 + 100, 7, (jd, planet) => {
			assert.equal(planet, 7);
			seen.push(jd);
			return [0, 0, 20 + 1e-4 * (jd - T0 - 98) ** 2];
		});
		assert.ok(Math.min(...seen) >= T0 - 9);
		assert.ok(Math.max(...seen) <= T0 + 100 + 17);
	});

	test('rejects bad input', () => {
		const still = along(() => 1);
		assert.throws(() => encounters(T0, T0 + 36526, 4, still), RangeError);
		assert.throws(() => encounters(T0, T0 - 1, 4, still), RangeError);
		assert.throws(() => encounters(NaN, T0, 4, still), TypeError);
		for (const planet of [0, 1, 10, 2.5]) assert.throws(() => encounters(T0, T0 + 1, planet, still), RangeError);
		const broken = along(() => NaN);
		assert.throws(() => encounters(T0, T0 + 1, 4, broken), TypeError);
	});
});

/**
 * Body j drifts across 0° Aries at 0.9° a day while body i stays `offset(t)` degrees ahead of it, so the zodiac wrap is
 * always part of the test. Bodies are 1 (i) and 0 (j).
 */
const pair = (offset, speed) => (jd, body) => {
	const t = jd - T0;
	const base = 355 + 0.9 * t;
	return body === 1 ? { lon: norm(base + offset(t)), speed: 0.9 + speed(t) } : { lon: norm(base), speed: 0.9 };
};

describe('cycles', () => {
	test('alternates new and full moons through ten years without extra events at the wrap', () => {
		const sky = pair(
			(t) => 12.2 * t - 10,
			() => 12.2
		);
		const found = cycles(T0, T0 + 3653, 1, 0, sky);
		assert.equal(found.length, Math.floor((12.2 * 3653 - 10) / 180) + 1);
		found.forEach(({ jd, angle }, k) => {
			assert.equal(angle, k % 2 ? 180 : 0);
			near(jd, T0 + (10 + 180 * k) / 12.2, MINUTE);
		});
	});

	test('gives the same events with the bodies swapped', () => {
		const sky = pair(
			(t) => 12.2 * t - 10,
			() => 12.2
		);
		const one = cycles(T0, T0 + 100, 1, 0, sky);
		const other = cycles(T0, T0 + 100, 0, 1, sky);
		assert.equal(one.length, other.length);
		one.forEach((event, k) => {
			assert.equal(event.angle, other[k].angle);
			near(event.jd, other[k].jd, MINUTE);
		});
	});

	test('finds all three passes of a retrograde loop, at either aspect', () => {
		const w = (2 * Math.PI) / 365;
		const loop = (t) => 0.05 * t + 20 * Math.sin(w * t);
		for (const angle of [0, 180]) {
			const sky = pair(
				(t) => angle + loop(t),
				(t) => 0.05 + 20 * w * Math.cos(w * t)
			);
			const found = cycles(T0 - 100, T0 + 400, 1, 0, sky);
			assert.deepEqual(
				found.map((event) => event.angle),
				[angle, angle, angle]
			);
			near(found[0].jd, T0, MINUTE);
			assert.ok(found[0].jd < found[1].jd && found[1].jd < found[2].jd);
			for (const { jd } of found) near(loop(jd - T0), 0, 1e-4);
		}
	});

	const turning = (c, depth) =>
		pair(
			(t) => 0.001 * (t - c) ** 2 + depth,
			(t) => 0.002 * (t - c)
		);

	test('separates two passes around a station inside one step', () => {
		const found = cycles(T0, T0 + 30, 1, 0, turning(10.9, -0.0001));
		assert.equal(found.length, 2);
		near(found[0].jd, T0 + 10.9 - Math.sqrt(0.1), MINUTE);
		near(found[1].jd, T0 + 10.9 + Math.sqrt(0.1), MINUTE);
	});

	/** Moves forward at both ends but backward around c, with passes at c and `half` days to either side. */
	const wiggle = (c, half, scale) =>
		pair(
			(t) => scale * ((t - c) ** 3 - half ** 2 * (t - c)),
			(t) => scale * (3 * (t - c) ** 2 - half ** 2)
		);
	const passes = (found, c, half) => {
		assert.deepEqual(
			found.map((event) => event.angle),
			[0, 0, 0]
		);
		found.forEach(({ jd }, k) => near(jd, T0 + c + (k - 1) * half, MINUTE));
	};

	test('finds a whole retrograde loop inside one step', () => {
		passes(cycles(T0 - 1, T0 + 1, 1, 0, wiggle(0, 0.5, 0.001)), 0, 0.5);
	});

	test('finds a loop shorter than the sampling, wherever it falls', () => {
		for (let c = 4; c < 6.2; c += 0.07) passes(cycles(T0, T0 + 10, 1, 0, wiggle(c, 0.1, 0.01)), c, 0.1);
	});

	test('counts a touch at the station once and a near miss not at all', () => {
		for (const c of [10, 10.9]) {
			const found = cycles(T0, T0 + 30, 1, 0, turning(c, 0));
			assert.equal(found.length, 1);
			near(found[0].jd, T0 + c, MINUTE);
			assert.deepEqual(cycles(T0, T0 + 30, 1, 0, turning(c, 0.001)), []);
		}
	});

	test('reports an event on a sample or on either end once', () => {
		const sky = pair(
			(t) => t - 4,
			() => 1
		);
		for (const [from, to] of [
			[0, 10],
			[4, 10],
			[0, 4],
			[4, 4]
		]) {
			const found = cycles(T0 + from, T0 + to, 1, 0, sky);
			assert.equal(found.length, 1);
			assert.equal(found[0].angle, 0);
			near(found[0].jd, T0 + 4, MINUTE);
		}
	});

	test('ignores jumps in the data', () => {
		for (const size of [5e-7, 0.00001, 0.0005, 0.25, 45]) {
			for (const speed of [0, 0.1]) {
				const sky = pair(
					(t) => speed * (t - 5.3) + (t < 5.3 ? -size : size),
					() => speed
				);
				assert.deepEqual(cycles(T0, T0 + 20, 1, 0, sky), []);
			}
		}
	});

	test('never evaluates outside the interval', () => {
		const sky = turning(10.9, -0.0001);
		cycles(T0, T0 + 15, 1, 0, (jd, body) => {
			assert.ok(jd >= T0 && jd <= T0 + 15);
			return sky(jd, body);
		});
	});

	test('rejects bad input', () => {
		const sky = pair(
			() => 90,
			() => 0
		);
		assert.throws(() => cycles(T0, T0 + 3654, 1, 0, sky), RangeError);
		assert.throws(() => cycles(T0, T0 - 1, 1, 0, sky), RangeError);
		assert.throws(() => cycles(T0, Infinity, 1, 0, sky), TypeError);
		assert.throws(() => cycles(T0, T0 + 1, 1, 1, sky), RangeError);
		assert.throws(() => cycles(T0, T0 + 1, 1, 10, sky), RangeError);
		assert.throws(() => cycles(T0, T0 + 1, 1, 0, () => ({ lon: NaN, speed: 0 })), TypeError);
	});
});

test('rejects a flat minimum spanning twenty seconds', () => {
	assert.deepEqual(
		encounters(
			T0 - 1,
			T0 + 1,
			3,
			along((t) => 1 + Math.max(0, Math.abs(t) - 10 / 86400) ** 2)
		),
		[]
	);
});
test('a sampled station does not hide a nearby reversal', () => {
	const hits = cycles(T0, T0 + 2, 1, 0, (t, i) => {
		const x = t - T0 - 1;
		return i
			? { lon: 0.1 * (x ** 3 / 3 - 0.06 * x ** 2 + 0.0001), speed: 0.1 * x * (x - 0.12) }
			: { lon: 0, speed: 0 };
	});
	assert.equal(hits.length, 3);
	assert.ok(hits.every((e) => e.angle === 0));
});
