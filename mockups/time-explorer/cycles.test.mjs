import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planetaryHour, retroCycles } from './cycles.mjs';

const MINUTE = 1 / 1440;
const DAY = 2461041.5; // Thursday 2026-01-01 00:00 UTC

// Retrograde for `half` days either side of DAY, repeating every `period` days.
const orbit = (period, half) => (jd) => {
	const w = (2 * Math.PI) / period;
	return { lon: 0, speed: Math.cos(w * half) - Math.cos(w * (jd - DAY)) };
};
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) <= MINUTE, `${actual} is not ${expected}`);
const checkCycles = (actual, expected) => {
	assert.equal(actual.length, expected.length);
	expected.forEach(([start, end], n) => {
		near(actual[n].start, DAY + start);
		near(actual[n].end, DAY + end);
	});
};

test('finds every cycle in order, with full endpoints outside the bounds', () => {
	const cycles = retroCycles(DAY, DAY + 232, 2, orbit(116, 10.3));
	checkCycles(cycles, [
		[-10.3, 10.3],
		[105.7, 126.3],
		[221.7, 242.3]
	]);
});

test('recovers a cycle from bounds inside it, for every planet', () => {
	const shapes = [
		[116, 10.3],
		[584, 21],
		[780, 36],
		[399, 60],
		[378, 69],
		[370, 76],
		[367, 79],
		[366, 80]
	];
	shapes.forEach(([period, half], n) => {
		checkCycles(retroCycles(DAY + 1, DAY + 1, n + 2, orbit(period, half)), [[-half, half]]);
	});
});

test('catches overlaps shorter than a sampling step and ignores near misses', () => {
	const position = orbit(366, 80);
	checkCycles(retroCycles(DAY - 87, DAY - 79.9, 9, position), [[-80, 80]]);
	checkCycles(retroCycles(DAY + 79.9, DAY + 87, 9, position), [[-80, 80]]);
	assert.deepEqual(retroCycles(DAY + 80.1, DAY + 285.9, 9, position), []);
});

test('passes the planet index and rejects unusable input', () => {
	retroCycles(DAY, DAY + 1, 5, (_jd, i) => {
		assert.equal(i, 5);
		return { lon: 0, speed: 1 };
	});
	const direct = () => ({ lon: 0, speed: 1 });
	for (const i of [0, 1, 10, 2.5]) assert.throws(() => retroCycles(DAY, DAY + 1, i, direct), RangeError);
	assert.throws(() => retroCycles(DAY + 1, DAY, 2, direct), RangeError);
	assert.throws(() => retroCycles(DAY, DAY + 1, 2, () => ({ lon: 0, speed: NaN })), RangeError);
	assert.throws(() => retroCycles(DAY, DAY + 1, 2, () => ({ lon: 0, speed: -1 })), RangeError);
});

const rises = [-1, 0, 1, 2].map((day) => DAY + day + 0.25);
const sets = [-1, 0, 1, 2].map((day) => DAY + day + 0.75);

test('follows the Chaldean order through a day and night', () => {
	const planets = [];
	for (let n = 0; n < 24; n++) {
		const start = rises[1] + n / 24;
		const hour = planetaryHour(start + 1 / 48, rises, sets);
		assert.equal(hour.number, n + 1);
		near(hour.start, start);
		near(hour.end, start + 1 / 24);
		planets.push(hour.planet);
	}
	// Thursday starts with Jupiter, its night with the Moon.
	assert.deepEqual(planets.slice(0, 7), [5, 4, 0, 3, 2, 1, 6]);
	assert.equal(planets[12], 1);
	assert.equal(planets[23], 0);
});

test('starts each weekday with its own ruler', () => {
	const rulers = [5, 3, 6, 0, 1, 4, 2]; // Thursday to Wednesday
	rulers.forEach((planet, day) => {
		const sunrise = DAY + day + 0.25;
		assert.equal(planetaryHour(sunrise, [sunrise, sunrise + 1], [sunrise + 0.5]).planet, planet);
	});
});

test('keeps the weekday cycle for negative Julian days', () => {
	assert.equal(planetaryHour(-4.25, [-4.25, -3.25], [-3.75]).planet, 5); // Thursday
	const rulers = [5, 3, 6, 0, 1, 4, 2]; // Thursday to Wednesday
	rulers.forEach((planet, day) => {
		const sunrise = DAY - 7 * 400000 + day + 0.25;
		assert.equal(planetaryHour(sunrise, [sunrise, sunrise + 1], [sunrise + 0.5]).planet, planet);
	});
});

test('switches exactly at sunset and sunrise, with unequal hours and unsorted input', () => {
	const shortDay = [DAY + 1.3, DAY + 0.3];
	const sunset = [DAY + 0.7];
	const last = planetaryHour(DAY + 0.7 - MINUTE, shortDay, sunset);
	assert.equal(last.number, 12);
	near(last.end - last.start, 0.4 / 12);
	const first = planetaryHour(DAY + 0.7, shortDay, sunset);
	assert.equal(first.number, 13);
	near(first.end - first.start, 0.6 / 12);
	assert.equal(planetaryHour(rises[2], rises, sets).number, 1);
	assert.equal(planetaryHour(rises[2], rises, sets).planet, 3);
});

test('takes the weekday from the local date at sunrise', () => {
	const sunrise = DAY - 0.125; // Wednesday 21:00 UTC, Thursday 06:00 at UTC+9
	const args = [sunrise, [sunrise, sunrise + 1], [sunrise + 0.5]];
	assert.equal(planetaryHour(...args).planet, 2);
	assert.equal(planetaryHour(...args, 9).planet, 5);
});

test('returns null for polar or incomplete data', () => {
	const noon = DAY + 0.5;
	assert.equal(planetaryHour(noon, [], []), null);
	assert.equal(planetaryHour(noon, [null, NaN], [null]), null);
	assert.equal(planetaryHour(noon, [DAY + 0.25], sets), null);
	assert.equal(planetaryHour(noon, rises, []), null);
	assert.equal(planetaryHour(noon, [DAY - 30, DAY + 30], [DAY + 0.75]), null);
	assert.equal(planetaryHour(NaN, rises, sets), null);
});
