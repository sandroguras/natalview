import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { lifetime45, daylight45, road45, milestones45 } from './journey45.mjs';
const sw = new Swiss();
await sw.initSwissEph();
test('daylight varies with latitude and season and supports polar day and night', () => {
	assert.equal(daylight45(null, 0), null);
	assert.equal(daylight45(80, 23), 1440);
	assert.equal(daylight45(80, -23), 0);
	assert.equal(daylight45(-80, 23), 0);
	assert.ok(Math.abs(daylight45(51.5, 23.44) - 998) < 1);
	assert.ok(Math.abs(daylight45(51.5, -23.44) - 470) < 1);
});
test('day one, leap year and repeated playback preserve samples', () => {
	const through = lifetime45(sw, 2451545, 51.5);
	const first = through(2451545)[0];
	assert.equal(first.km, 0);
	assert.equal(first.turns, 0);
	const year = through(2451911);
	assert.equal(year.length, 367);
	assert.equal(year[0], first);
	assert.ok(year[365].turns > 0.999 && year[365].turns < 1);
	assert.ok(year[365].km > 938e6 && year[365].km < 941e6);
	assert.equal(through(2451600), year);
});
test('daylight interpolation stays within one minute of daily declination in London', () => {
	const days = lifetime45(sw, 2451545, 51.5)(2451910);
	for (const q of days) assert.ok(Math.abs(daylight45(51.5, sw.calc_ut(q.jd, 0, 2050)[1]) - q.minutes) < 1);
});
test('elapsed days and orbital distance remain monotonic over 27 years', () => {
	const days = lifetime45(sw, 2451545, null)(2451545 + 9860.8);
	assert.equal(days.length, 9861);
	assert.equal(days.at(-1).minutes, null);
	assert.ok(Math.abs(days.at(-1).turns - 27) < 0.01);
	assert.ok(days.every((q, i) => !i || (q.km > days[i - 1].km && q.turns > days[i - 1].turns)));
});
test('orbital diagram maps the highlighted Earth back to its day', () => {
	const points = [];
	const ctx = new Proxy(
		{
			arc: (x, y, r) => {
				if (r === 7) points.push([x, y]);
			},
			createRadialGradient: () => ({ addColorStop() {} })
		},
		{ get: (o, k) => o[k] ?? (() => {}) }
	);
	const days = lifetime45(sw, 2451545, 0)(2451600);
	const hit = road45(
		{ clientWidth: 300, clientHeight: 300, getContext: () => ctx },
		{ days, selected: 37, hover: -1, dark: true, roll: 20, tilt: 50 }
	);
	assert.equal(hit(...points[0]), 37);
	assert.equal(hit(0, 0), -1);
});

test('UTC birthdays include leap day and elapsed milestones use zero as the starting point', () => {
	const birth = Date.parse('2000-02-29T23:59Z') / 86400000 + 2440587.5;
	const marks = milestones45(birth, 1461);
	assert.deepEqual(
		marks.map((q) => q.index),
		[365, 730, 1000, 1095, 1461]
	);
	assert.equal(marks.at(-1).label, 'Birthday 4');
	assert.deepEqual(milestones45(birth, 20), []);
});
