// Run with: node --test mockups/explorer-events.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findEvents } from './explorer-events.mjs';

const START = 2461000.5;
const MINUTE = 1 / 1440;
const mod = (x) => ((x % 360) + 360) % 360;

/** Move one planet with lon(t) and speed(t), t in days from START. Park the others at a fixed longitude. */
const moving = (planet, lon, speed, parked) => (jd, index) =>
	index === planet ? { lon: mod(lon(jd - START)), speed: speed(jd - START) } : { lon: parked, speed: 0 };

function assertTimes(events, expected) {
	assert.equal(events.length, expected.length);
	events.forEach((event, i) => assert.ok(Math.abs(event.jd - START - expected[i]) < MINUTE, `event ${i}`));
}

test('finds every aspect on both sides of all seven targets across the 360 degree wrap', () => {
	const natal = [0.3, 11.7, 48.2, 133.9, 201.4, 278.6, 359.8];
	const position = moving(
		5,
		(t) => 350 + t,
		() => 1,
		25.05
	);
	const expected = natal
		.flatMap((lon, target) =>
			[0, 60, -60, 90, -90, 120, -120, 180].flatMap((offset) => {
				const t = mod(lon + offset - 350);
				return [t, t + 360].map((time) => ({ time, target, angle: Math.abs(offset) }));
			})
		)
		.filter(({ time }) => time <= 365)
		.sort((a, b) => a.time - b.time);

	const events = findEvents(START, START + 365, natal, position);
	assertTimes(
		events,
		expected.map(({ time }) => time)
	);
	assert.deepEqual(
		events.map(({ planet, target, angle }) => ({ planet, target, angle })),
		expected.map(({ target, angle }) => ({ planet: 5, target, angle }))
	);
});

test('finds all three retrograde passes across 0 Aries', () => {
	const [a, b, c] = [100.3, 180.7, 250.2];
	const k = 1e-5;
	const position = moving(
		7,
		(t) => k * (t - a) * (t - b) * (t - c),
		(t) => k * ((t - b) * (t - c) + (t - a) * (t - c) + (t - a) * (t - b)),
		45
	);
	const events = findEvents(START, START + 365, Array(7).fill(0), position).filter(({ target }) => target === 0);
	assertTimes(events, [a, b, c]);
	assert.ok(events.every(({ planet, angle }) => planet === 7 && angle === 0));
});

test('separates a brief double crossing at a station from a near miss', () => {
	const station = 51.1;
	const curve = 0.001;
	// The planet turns retrograde this many degrees past the square, or short of it when negative.
	const run = (overshoot) =>
		findEvents(
			START,
			START + 100,
			Array(7).fill(10),
			moving(
				9,
				(t) => 100 + overshoot - curve * (t - station) ** 2,
				(t) => -2 * curve * (t - station),
				55
			)
		).filter(({ target }) => target === 0);

	const half = Math.sqrt(1e-4 / curve);
	const events = run(1e-4);
	assertTimes(events, [station - half, station + half]);
	assert.ok(events.every(({ angle }) => angle === 90));
	assert.deepEqual(run(-1e-4), []);
});

test('ignores a station that touches a level without crossing it', () => {
	// Stations between samples (1 and 51.1) and on a sample (50), approached from below and above.
	for (const [days, station] of [
		[2, 1],
		[100, 51.1],
		[100, 50]
	]) {
		for (const curve of [-0.001, 0.001]) {
			for (const natal of [10, 10.1]) {
				const position = moving(
					9,
					(t) => natal + 90 + curve * (t - station) ** 2,
					(t) => 2 * curve * (t - station),
					55
				);
				const events = findEvents(START, START + days, Array(7).fill(natal), position);
				assert.deepEqual(events, [], `station ${station}, curve ${curve}, natal ${natal}`);
			}
		}
	}
});

test('reports one crossing when the planet pauses on a level and continues', () => {
	const position = moving(
		9,
		(t) => 100 + 1e-4 * (t - 50) ** 3,
		(t) => 3e-4 * (t - 50) ** 2,
		55
	);
	const events = findEvents(START, START + 100, Array(7).fill(10), position).filter(
		({ target, angle }) => target === 0 && angle === 90
	);
	assertTimes(events, [50]);
});

test('reports events on the range limits and on a sample exactly once', () => {
	const position = moving(
		6,
		(t) => 10 + t / 4,
		() => 1 / 4,
		55
	);
	const natal = [10, 25, 10, 10, 10, 10, 10];
	const events = findEvents(START, START + 240, natal, position).filter(({ target }) => target < 2);
	assert.deepEqual(events, [
		{ jd: START, planet: 6, target: 0, angle: 0 },
		{ jd: START + 60, planet: 6, target: 1, angle: 0 },
		{ jd: START + 240, planet: 6, target: 0, angle: 60 }
	]);
});

test('samples a quiet year with fewer than 1,000 position calls', () => {
	let calls = 0;
	const events = findEvents(START, START + 365, Array(7).fill(0), () => {
		calls++;
		return { lon: 45, speed: 0 };
	});
	assert.deepEqual(events, []);
	assert.ok(calls < 1000, `${calls} calls`);
});

test('rejects invalid input and missing positions', () => {
	const still = () => ({ lon: 45, speed: 0 });
	assert.throws(() => findEvents(START, START - 1, Array(7).fill(0), still), RangeError);
	assert.throws(() => findEvents(START, Infinity, Array(7).fill(0), still), RangeError);
	assert.throws(() => findEvents(START, START + 1, [0], still), TypeError);
	assert.throws(() => findEvents(START, START + 1, Array(7).fill(0), () => ({ lon: NaN, speed: 0 })), /No position/);
});
test('ignores tangencies at either endpoint but preserves a stationary crossing', () => {
	for (const x of [0, 2]) {
		for (const power of [2, 3]) {
			const fn = moving(
				5,
				(t) => 100 - 0.001 * (t - x) ** power,
				(t) => -0.001 * power * (t - x) ** (power - 1),
				55
			);
			const hits = findEvents(START, START + 2, Array(7).fill(10), fn).filter((e) => e.target === 0);
			assertTimes(hits, power === 3 ? [x] : []);
		}
	}
});
test('Swiss verifies crossings and repeated Saturn return for J2000', async () => {
	const { default: Swiss } = await import(process.cwd() + '/node_modules/swisseph-wasm/src/swisseph.js');
	const sw = new Swiss();
	await sw.initSwissEph();
	const pos = (jd, i) => {
		let v = sw.calc_ut(jd, i, 258);
		return { lon: v[0], speed: v[3] };
	};
	const natal = Array.from({ length: 7 }, (_, i) => pos(2451545, i).lon);
	const hits = findEvents(2461771.5, 2462502.5, natal, pos);
	const returns = hits.filter((x) => x.planet === 6 && x.target === 6 && x.angle === 0);
	assert.equal(returns.length, 3);
	for (const { jd, planet, target, angle } of hits) {
		const d = (t) => mod(pos(t, planet).lon - natal[target] + 180) - 180;
		assert.ok(Math.abs(Math.abs(d(jd)) - angle) < 0.0001);
		const sign = d(jd) < 0 ? -1 : 1;
		const distance = (t) => mod(d(t) - sign * angle + 180) - 180;
		assert.ok(distance(jd - MINUTE) * distance(jd + MINUTE) < 0);
	}
});

test('AC and MC have separate indexes and preserve exact crossing times', () => {
	const events = findEvents(
		START,
		START + 4,
		[10, 20, 30, 40, 50, 60, 70, 101, 103],
		moving(
			6,
			(t) => 100 + t,
			() => 1,
			287
		)
	).filter((e) => e.planet === 6 && e.angle === 0);
	assert.deepEqual(
		events.map((e) => e.target),
		[7, 8]
	);
	assertTimes(events, [1, 3]);
});

test('a crossing just after the UTC minute keeps its displayed minute for different search origins', () => {
	const crossing = 1071 * MINUTE + 0.1 / 86400;
	const position = moving(
		6,
		(t) => 90 + (t - crossing) / 10,
		() => 0.1,
		0
	);
	for (const offset of [0, 0.125, 0.3, 0.7, 0.74]) {
		const hits = findEvents(START + offset, START + offset + 2, [0, 20, 40, 60, 80, 100, 120], position, [6], [90]);
		assert.equal(hits.length, 1);
		assert.equal(Math.floor((hits[0].jd - START) / MINUTE), 1071);
	}
});
