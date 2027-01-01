// returns30.test.mjs
// Run with: node --test returns30.test.mjs (not executed when written)
import test from 'node:test';
import assert from 'node:assert/strict';
import { return30 } from './returns30.mjs';

const T0 = 2451544; // lies on the Moon's sampling grid
const mod = (x) => ((x % 360) + 360) % 360;
const near = (a, b, tolerance = 1e-7) => assert.ok(a !== null && Math.abs(a - b) <= tolerance, `${a} is not near ${b}`);
const linear =
	(speed, start = 0) =>
	(t) => ({ lon: mod(start + speed * (t - T0)) });
const loop = (speed, size, period) => (t) => ({
	lon: mod(speed * (t - T0) + size * Math.sin((2 * Math.PI * (t - T0)) / period))
});
const SPEEDS = [0.9856, 13.176, 0.9856, 0.9856, 0.524, 0.0831, 0.03346];
const LOOPS = [
	[2, 0.9856, 24, 116],
	[3, 0.9856, 50, 300],
	[4, 0.524, 85, 780],
	[5, 0.0831, 11, 399],
	[6, 0.03346, 6, 378]
];

test('finds both directions for every body with bounded sampling', () => {
	SPEEDS.forEach((speed, body) => {
		let calls = 0;
		const path = linear(speed);
		const position = (t, b) => {
			assert.equal(b, body);
			calls++;
			return path(t);
		};
		near(return30(T0, body, 90, position, 1), T0 + 90 / speed);
		near(return30(T0, body, 90, position, -1), T0 - 270 / speed);
		assert.ok(calls < 1000, `body ${body} used ${calls} calls`);
	});
});

test('crosses 0/360 and accepts unnormalized targets', () => {
	const moon = linear(13.176, 350);
	for (const target of [10, 370, -350]) {
		near(return30(T0, 1, target, moon, 1), T0 + 20 / 13.176);
	}
});

test('never reports the antipode', () => {
	const moon = linear(13.176, 170);
	near(return30(T0, 1, 0, moon, 1), T0 + 190 / 13.176);
	near(return30(T0 + 2, 1, 0, moon, -1), T0 - 170 / 13.176);
});

test('backward is inclusive and forward is strict, on and off the grid', () => {
	const moon = linear(13.176);
	for (const jd of [T0, T0 + 1.2345]) {
		const target = moon(jd).lon;
		near(return30(jd, 1, target, moon, -1), jd);
		assert.ok(return30(jd, 1, target, moon, -1) <= jd);
		near(return30(jd, 1, target, moon, 1), jd + 360 / 13.176);
	}
});

test('matches a dense scan through retrograde passes and navigates back exactly', () => {
	for (const [body, speed, size, period] of LOOPS) {
		const position = loop(speed, size, period);
		const end = T0 + (1.5 * 360) / speed;
		for (const target of [17.3, 143.7, 301.1]) {
			const gap = (t) => mod(position(t).lon - target + 180) - 180;
			const expected = [];
			const dt = 0.1;
			for (let t = T0, a = gap(t); t < end; t += dt) {
				const b = gap(t + dt);
				if (a >= 0 !== b >= 0 && Math.abs(a - b) < 180) expected.push(t);
				a = b;
			}
			const forward = [];
			for (let r = return30(T0, body, target, position, 1); r !== null && r < end;) {
				forward.push(r);
				assert.ok(Math.abs(gap(r)) < 1e-7);
				r = return30(r, body, target, position, 1);
			}
			assert.ok(expected.length > 0);
			assert.equal(forward.length, expected.length, `body ${body}, target ${target}`);
			forward.forEach((r, i) => near(r, expected[i], 0.11));
			const back = [];
			for (let r = return30(end, body, target, position, -1); r !== null && r > T0;) {
				back.push(r);
				r = return30(r - 1e-6, body, target, position, -1);
			}
			assert.deepEqual(back.reverse(), forward);
		}
	}
});

test('separates a double pass, an exact touch and a near miss at a station', () => {
	const [, speed, size, period] = LOOPS[0];
	const w = (2 * Math.PI) / period;
	const mercury = loop(speed, size, period);
	const phase = Math.acos(-speed / (size * w)) / w;
	const top = T0 + phase;
	const bottom = T0 + period - phase;
	const peak = mercury(top).lon;

	const first = return30(top - 5, 2, peak - 1e-6, mercury, 1);
	const second = return30(first, 2, peak - 1e-6, mercury, 1);
	assert.ok(first < top && top < second && second - first < 0.1);
	assert.equal(return30(top, 2, peak - 1e-6, mercury, -1), first);

	const touch = return30(top - 5, 2, peak, mercury, 1);
	near(touch, top, 1e-4);
	assert.ok(return30(touch, 2, peak, mercury, 1) > bottom);
	assert.ok(return30(top - 5, 2, peak + 1e-6, mercury, 1) > bottom);
	near(return30(bottom + 5, 2, mercury(bottom).lon, mercury, -1), bottom, 1e-4);
});

test('returns null for invalid input, bad ephemeris data and no crossing', () => {
	const sun = linear(0.9856);
	for (const bad of [NaN, Infinity, -Infinity]) {
		assert.equal(return30(bad, 0, 90, sun, 1), null);
		assert.equal(return30(T0, 0, bad, sun, 1), null);
		assert.equal(
			return30(T0, 0, 90, () => ({ lon: bad }), 1),
			null
		);
	}
	for (const body of [-1, 7, 1.5, undefined]) assert.equal(return30(T0, body, 90, sun, 1), null);
	for (const direction of [0, 2, undefined]) assert.equal(return30(T0, 0, 90, sun, direction), null);
	assert.equal(
		return30(T0, 0, 90, () => null, 1),
		null
	);
	const cutOff = (t) => (t > T0 + 30 ? { lon: NaN } : sun(t));
	assert.equal(return30(T0, 0, 90, cutOff, 1), null);
	assert.equal(
		return30(T0, 6, 90, () => ({ lon: 10 }), 1),
		null
	);
	assert.equal(
		return30(T0, 6, 90, () => ({ lon: 10 }), -1),
		null
	);
});
