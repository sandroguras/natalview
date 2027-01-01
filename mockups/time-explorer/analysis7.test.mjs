import assert from 'node:assert/strict';
import test from 'node:test';
import { analyze7, voidMoon7 } from './analysis7.mjs';

const mod = (x) => ((x % 360) + 360) % 360;
/** The given longitudes, with the remaining planets together at 45°. */
const chart = (...lons) => [...lons, ...Array(10 - lons.length).fill(45)];
const patterns = (...lons) => analyze7(chart(...lons), null).patterns;

test('finds each pattern once, across 0° too', () => {
	const trine = [{ name: 'Grand trine', indices: [0, 1, 2] }];
	assert.deepEqual(patterns(0, 120, 240), trine);
	assert.deepEqual(patterns(358, 118, 238), trine);
	assert.deepEqual(patterns(0, 180, 90), [{ name: 'T-square', indices: [0, 1, 2] }]);
	assert.deepEqual(patterns(0, 90, 180, 270), [{ name: 'Grand cross', indices: [0, 1, 2, 3] }]);
	assert.deepEqual(patterns(), []);
});

test('includes a 5° orb and nothing wider', () => {
	assert.equal(patterns(0, 125, 240).length, 1);
	assert.deepEqual(patterns(0, 125.1, 240), []);
});

test('counts signs, scores dominance and finds house rulers', () => {
	const lons = chart(0, 120, 240);
	const cusps = [null, ...Array.from({ length: 12 }, (_, i) => mod(350 + 30 * i))];
	const result = analyze7(lons, cusps);
	assert.deepEqual(result.elements, [3, 7, 0, 0]);
	assert.deepEqual(result.modalities, [1, 8, 1]);
	assert.deepEqual(result.rulers, [5, 4, 3, 2, 1, 0, 2, 3, 4, 5, 6, 6]);
	assert.deepEqual(result.dominance, [4, 2, 2, 6, 6, 6, 6, 6, 6, 6]);

	const timeless = analyze7(lons, null);
	assert.deepEqual(timeless.rulers, []);
	assert.equal(timeless.dominance[0], 2);
});

test('rejects malformed input', () => {
	assert.throws(() => analyze7([1, 2], null), TypeError);
	assert.throws(() => analyze7(chart(NaN), null), TypeError);
	assert.throws(() => analyze7(chart(), [0, 30, 60]), TypeError);
});

const T = 2460000;
/** Uniform motion: the Moon at 12° a day, everything else at rest at `rest` unless given as [longitude, speed]. */
const sky =
	(moon, rest, moving = {}) =>
	(jd, i) => {
		assert.ok(i >= 0 && i <= 6, 'asks for traditional planets only');
		const [lon, speed] = i === 1 ? [moon, 12] : (moving[i] ?? [rest, 0]);
		return { lon: mod(lon + speed * (jd - T)), speed };
	};
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} is not ${expected}`);

test('starts at sign entry when there are no contacts', () => {
	const { start, end } = voidMoon7(T, sky(5, 40));
	near(start, T - 5 / 12);
	near(end, T + 25 / 12);
});

test('uses the last contact, past or upcoming, with a retrograde planet', () => {
	near(voidMoon7(T, sky(5, 40, { 6: [62, 0] })).start, T - 3 / 12);
	near(voidMoon7(T, sky(5, 40, { 6: [62, 0], 2: [80, -1] })).start, T + 15 / 13);
});

test('handles 360° for the Moon and for a planet retrograding over it', () => {
	const { start, end } = voidMoon7(T, sky(350, 10, { 4: [1, -2] }));
	near(start, T + 11 / 14);
	near(end, T + 10 / 12);
});

test('gives a contact at ingress to the next sign, and moves on when called at an ingress', () => {
	const position = sky(5, 40, { 6: [90, 0] });
	const { start, end } = voidMoon7(T, position);
	near(start, T - 5 / 12);
	near(voidMoon7(end, position).end, end + 30 / 12);
});

test('keeps the current sign just before an ingress', () => {
	const position = sky(29.9999995, 40);
	const { start, end } = voidMoon7(T, position);
	near(start, T - 29.9999995 / 12);
	near(end, T + 0.0000005 / 12);
	assert.ok(end > T);
	near(voidMoon7(end, position).end, end + 30 / 12);
});

test('counts a contact just before ingress', () => {
	const { start, end } = voidMoon7(T, sky(5, 40, { 6: [89.9999995, 0] }));
	near(start, T + 24.9999995 / 12);
	near(end, T + 25 / 12);
	assert.ok(start < end);
});

test('matches a minute scan of uneven motion with few position calls', () => {
	// Mean motion plus one sine term per body. Mercury (2) and Mars (4) turn retrograde.
	const orbits = [
		[280, 0.986, 1.9, 0.0172],
		[100, 13.176, 6.3, 0.228],
		[265, 0.986, 22, 0.09],
		[310, 1, 10, 0.03],
		[70, 0.5, 40, 0.02],
		[200, 0.08, 10, 0.016],
		[359, 0.03, 6, 0.0165]
	];
	let calls = 0;
	const position = (jd, i) => {
		calls++;
		const [base, rate, size, k] = orbits[i];
		const x = jd - T;
		return { lon: mod(base + rate * x + size * Math.sin(k * x)), speed: rate + size * k * Math.cos(k * x) };
	};
	const moonSign = (jd) => Math.floor(position(jd, 1).lon / 30);
	const elongation = (jd, i) => mod(position(jd, 1).lon - position(jd, i).lon);
	// Which gap between contact angles the elongation is in: it changes at an exact contact.
	const zone = (x) => [60, 90, 120, 180, 240, 270, 300].filter((angle) => x >= angle).length;
	const state = (jd) => [moonSign(jd), ...[0, 2, 3, 4, 5, 6].map((i) => zone(elongation(jd, i)))].join();

	for (let t = T; t < T + 90; t += 1.37) {
		calls = 0;
		const { start, end } = voidMoon7(t, position);
		assert.ok(calls < 100, `${calls} calls`);
		let jd = end - 1e-5;
		assert.ok(end > t);
		assert.equal(moonSign(jd), moonSign(t));
		assert.notEqual(moonSign(end + 1e-5), moonSign(t));
		const before = state(jd);
		while (state(jd) === before) jd -= 1 / 1440;
		assert.ok(start >= jd - 1e-6 && start <= jd + 1 / 1440 + 1e-6, `start ${start}, scan ${jd}`);
	}
});
