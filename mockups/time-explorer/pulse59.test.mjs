import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findEvents } from './explorer-events.mjs';
import { ageAt, birthday } from './time-lords.mjs';
import { pulses59, rhythm59, index59 } from './pulse59.mjs';
const julian = (iso) => Date.parse(iso + 'Z') / 864e5 + 2440587.5;
test('Feb 29 year boundaries preserve the birth instant and include the leap day', () => {
	const born = julian('2000-02-29T12:30');
	const a = birthday(born, 23),
		b = birthday(born, 24);
	assert.equal(a, julian('2023-02-28T12:30'));
	assert.equal(b - a, 366);
	assert.equal(ageAt(born, b - 1e-5), 23);
	assert.equal(ageAt(born, b), 24);
});
test('all ten natal targets use exact contacts and exclude next birthday', () => {
	const lons = Array.from({ length: 10 }, (_, i) => i);
	const position = (t, i) => ({ lon: i === 0 || i === 1 ? t : 240, speed: i === 0 || i === 1 ? 1 : 0 });
	const run = (moon) => pulses59(0, 9, lons, position, findEvents, [0], moon);
	assert.deepEqual(
		run(false).map((q) => q.target),
		[0, 1, 2, 3, 4, 5, 6, 7, 8]
	);
	assert.equal(run(true).length, 18);
	assert.equal(pulses59(9, 10, lons, position, findEvents, [0], false)[0].target, 9);
});
test('quiet runs at either edge and ties for busiest full week', () => {
	const rows = [5, 6, 6.2, 11, 20, 21, 22, 23].map((day, i) => ({ day, target: i % 2 }));
	const a = rhythm59(rows, 31);
	assert.equal(a.peak, 4);
	assert.equal(a.week, 5);
	assert.equal(a.gap, 8);
	assert.equal(a.quiet, 12);
	assert.equal(rhythm59(rows, 40).quiet, 24);
	assert.equal(rhythm59(rows, 25, 1).quiet, 12);
	assert.equal(rhythm59(rows.slice(4), 25).quiet, 0);
	assert.equal(rhythm59(rows, 365, 2).gap, 365);
});
test('navigation includes simultaneous hits and wraps in both directions', () => {
	const a = [2, 2, 5, 20].map((day) => ({ day }));
	assert.equal(index59(a, 2, 1, 0), 1);
	assert.equal(index59(a, 2, -1, 0), 3);
	assert.equal(index59(a, 4), 2);
	assert.equal(index59(a, 21, 1), 0);
	assert.equal(index59([], 0), -1);
});
test('Swiss checks lunar and non-lunar hits across a full birthday year', async () => {
	const { default: Swiss } = await import(process.cwd() + '/node_modules/swisseph-wasm/src/swisseph.js');
	const sw = new Swiss();
	await sw.initSwissEph();
	const position = (jd, i) => {
		const v = sw.calc_ut(jd, i, 258);
		return { lon: v[0], speed: v[3] };
	};
	const lons = Array.from({ length: 10 }, (_, i) => position(2451545, i).lon);
	const events = pulses59(2461042, 2461407, lons, position, findEvents, [0, 60, 90, 120, 180], true);
	for (let i = 0; i < 10; i++) {
		const n = events.filter((q) => q.target === i && q.planet === 1 && q.angle === 0).length;
		assert.ok(n === 13 || n === 14);
	}
	for (const q of events) {
		const d = Math.abs(((position(q.jd, q.planet).lon - lons[q.target] + 540) % 360) - 180);
		assert.ok(Math.abs(q.angle - d) < 0.0001);
	}
});
