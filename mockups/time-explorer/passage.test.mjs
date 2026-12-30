// Run with: node --test passage.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passage } from './passage.mjs';

const T = 2460000.5;
const TWO_MINUTES = 2 / 1440;
const norm = (d) => ((d % 360) + 360) % 360;
const equal = (first) => Float64Array.from({ length: 13 }, (_, h) => (h ? norm(first + (h - 1) * 30) : 0));
const near = (actual, expected) =>
	assert.ok(actual !== null && Math.abs(actual - expected) <= TWO_MINUTES, `${actual} is not near ${expected}`);
const linear = (lon, speed) => (jd) => ({ lon: norm(lon + speed * (jd - T)), speed });
/** Turns retrograde at T, at longitude `peak`. */
const turning = (peak) => (jd) => ({ lon: norm(peak - 0.0005 * (jd - T) ** 2), speed: -0.001 * (jd - T) });

test('direct motion', () => {
	const r = passage(T, 5, equal(0), linear(100, 0.1));
	near(r.start, T - 100);
	near(r.end, T + 200);
	assert.deepEqual([r.house, r.previous, r.next, r.reentry], [4, 3, 5, false]);
});

test('retrograde motion enters over the far cusp', () => {
	const r = passage(T, 5, equal(0), linear(100, -0.1));
	near(r.start, T - 200);
	near(r.end, T + 100);
	assert.deepEqual([r.house, r.previous, r.next, r.reentry], [4, 5, 3, true]);
});

test('a house across 0° Aries, and house 12 next to house 1', () => {
	const r = passage(T, 5, equal(345), linear(355, 0.1));
	near(r.start, T - 100);
	near(r.end, T + 200);
	assert.deepEqual([r.house, r.previous, r.next, r.reentry], [1, 12, 2, false]);
});

test('a short slip over the cusp around a station counts', () => {
	const slip = Math.sqrt(0.01 / 0.0005);
	const before = passage(T - 50, 5, equal(0), turning(120.01));
	near(before.end, T - slip);
	assert.equal(before.next, 5);
	const after = passage(T + 50, 5, equal(0), turning(120.01));
	near(after.start, T + slip);
	assert.deepEqual([after.previous, after.reentry], [5, true]);
});

test('a station just short of the cusp does not', () => {
	const r = passage(T - 50, 5, equal(0), turning(119.99));
	near(r.end, T + Math.sqrt(29.99 / 0.0005));
	assert.deepEqual([r.house, r.next], [4, 3]);
});

test('a station exactly on the cusp touches it without crossing', () => {
	const away = Math.sqrt(30 / 0.0005);
	// From 50 days the search step lands on the station itself, from 40 it does not.
	for (const days of [50, 40]) {
		const before = passage(T - days, 5, equal(0), turning(120));
		near(before.end, T + away);
		assert.deepEqual([before.house, before.next], [4, 3]);
		const after = passage(T + days, 5, equal(0), turning(120));
		near(after.start, T - away);
		assert.deepEqual([after.house, after.previous, after.reentry], [4, 3, false]);
	}
});

test('a slip of about a minute counts', () => {
	const r = passage(T - 40, 5, equal(0), turning(120 + 0.0005 * 0.0005 ** 2));
	near(r.end, T - 0.0005);
	assert.equal(r.next, 5);
});

test('a planet that speeds up before its station still slips over the cusp', () => {
	const w = Math.PI / 51;
	const position = (jd) => {
		const angle = w * (jd - T + 2);
		return { lon: norm(120.001 - (0.2 / w) * (1 + Math.cos(angle))), speed: 0.2 * Math.sin(angle) };
	};
	const r = passage(T, 5, equal(0), position);
	near(r.end, T + Math.acos((0.001 * w) / 0.2 - 1) / w - 2);
	assert.deepEqual([r.house, r.next], [4, 5]);
});

test('null bounds when nothing is crossed in range', () => {
	const r = passage(T, 9, equal(0), linear(10, 0));
	assert.deepEqual(r, { house: 1, start: null, end: null, next: null, previous: null, reentry: false });
});

test('rejects other planets', () => {
	assert.throws(() => passage(T, 4, equal(0), linear(0, 1)), RangeError);
});

test('matches a dense scan on looping orbits, with few position calls', () => {
	const cusps = Float64Array.of(0, 350, 18, 50, 85, 110, 140, 170, 198, 230, 265, 290, 320);
	// Mean motion, synodic period and loop size, roughly those of the real planets.
	const orbits = {
		5: [0.0831, 398.9, 10],
		6: [0.0335, 378.1, 5.7],
		7: [0.01173, 369.7, 3],
		8: [0.006, 367.5, 1.9],
		9: [0.004, 366.7, 1.9]
	};
	const houseOf = (lon) => {
		for (let h = 1; h <= 12; h++) if (norm(lon - cusps[h]) < norm(cusps[(h % 12) + 1] - cusps[h])) return h;
	};
	let calls = 0;
	const position = (jd, i) => {
		calls++;
		const [mean, period, loop] = orbits[i];
		const w = (2 * Math.PI) / period;
		const t = jd - T;
		return { lon: norm(40 + mean * t + loop * Math.sin(w * t)), speed: mean + loop * w * Math.cos(w * t) };
	};
	const scan = (jd, dir, i, house) => {
		const inside = (days) => houseOf(position(jd + dir * days, i).lon) === house;
		let b = 0.25;
		while (inside(b)) b += 0.25;
		let a = b - 0.25;
		while (b - a > 1e-6) {
			const mid = (a + b) / 2;
			if (inside(mid)) a = mid;
			else b = mid;
		}
		return { jd: jd + dir * b, house: houseOf(position(jd + dir * b, i).lon) };
	};

	for (const i of [5, 6, 7, 8, 9]) {
		for (let k = -12; k <= 12; k++) {
			const jd = T + k * 97.3;
			calls = 0;
			const r = passage(jd, i, cusps, position);
			assert.ok(calls < 400, `${calls} calls for planet ${i}`);
			assert.equal(r.house, houseOf(position(jd, i).lon));
			const from = scan(jd, -1, i, r.house);
			const to = scan(jd, 1, i, r.house);
			near(r.start, from.jd);
			near(r.end, to.jd);
			assert.deepEqual([r.previous, r.next], [from.house, to.house]);
			assert.equal(r.reentry, position(from.jd, i).speed < 0);
		}
	}
});

test('a query at a tangency stays in the same house', () => {
	const r = passage(T, 5, equal(0), turning(120));
	assert.deepEqual([r.house, r.previous, r.next], [4, 3, 3]);
	near(r.start, T - Math.sqrt(60000));
	near(r.end, T + Math.sqrt(60000));
});
test('both search endpoints are inclusive', () => {
	for (const speed of [0.0005, -0.0005]) {
		const r = passage(T, 5, equal(0), linear(15, speed));
		near(r.start, T - 30000);
		near(r.end, T + 30000);
		assert.deepEqual([r.previous, r.next], speed > 0 ? [12, 2] : [2, 12]);
	}
});
