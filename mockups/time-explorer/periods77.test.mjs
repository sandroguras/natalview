import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { birthday } from './time-lords.mjs';
import { foundation77, periods77, window77 } from './periods77.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const geo = [0, 51.5, 0],
	birth = 2451545,
	chart = foundation77(sw, birth, geo);
const rows = (options = {}) =>
	periods77({ birth, chart, birthday, start: birth, end: birthday(birth, 100), ...options }).map((r) => r.segments);
test('London sample at age 26 matches the time lords on all five major tracks', () => {
	const t = birth + 9860;
	const active = rows({ start: t, end: t + 0.001 }).map((r) => r[0]);
	assert.deepEqual(
		active.slice(0, 6).map((s) => s.sign),
		[2, 1, 3, 8, 10, 10]
	);
	assert.deepEqual(
		active.slice(6, 9).map((s) => s.planet),
		[2, 4, 5]
	);
	assert.equal(active[0].end, birthday(birth, 27));
});
test('All rows tile their parent periods across 100 years, except node subdivisions', () => {
	for (const monthDays of [30, 365.25 / 12]) {
		const all = rows({ monthDays });
		all.forEach((segments, i) => {
			assert.equal(segments[0].start, birth);
			for (const [k, s] of segments.entries()) {
				assert.ok(s.end > s.start);
				if (k && i !== 7) assert.ok(Math.abs(s.start - segments[k - 1].end) < 1e-8);
			}
			assert.ok(segments.at(-1).end >= birthday(birth, 100));
		});
		assert.equal(all[8][0].end, birth + 129 * monthDays);
		assert.equal(all[10][209].end, all[8][0].end);
	}
});
test('Releasing moves to the opposite sign after the 211th month', () => {
	const spirit = rows()[3];
	assert.equal(spirit[12].start, birth + 211 * 30);
	assert.equal(spirit[12].sign, 8);
	assert.ok(spirit[12].bond);
	assert.equal(spirit[13].end, birth + 20 * 360);
});
test('Nocturnal chart starts with Moon, nodes move together and have no sub-lords', () => {
	const night = foundation77(sw, birth + 0.5, geo);
	assert.equal(night.day, false);
	assert.equal(night.order[0], 1);
	const a = rows({ chart: night, nodesAfterMars: true }),
		b = rows({ chart: night });
	assert.deepEqual(
		a[6].slice(0, 6).map((s) => s.planet),
		[1, 6, 5, 4, 7, 8]
	);
	assert.equal(b[6][4].planet, 0);
	assert.ok(!a[7].some((s) => s.start >= a[6][4].start && s.start < a[6][5].end));
});
test('Birthday belongs to next annual ruler and first month', () => {
	const t = birthday(birth, 4);
	const r = rows({ start: t, end: t + 1 });
	assert.equal(r[0].length, 1);
	assert.equal(r[0][0].sign, 4);
	assert.equal(r[1][0].start, t);
});
test('Time scale honours birth, upper limit and calendar ticks', () => {
	const limit = birth + 5000;
	for (const t of [birth - 500, birth, birth + 3000, limit]) {
		const w = window77(t, birth, 3652.5, limit);
		assert.ok(w.start >= birth && w.end <= limit);
		assert.equal(w.ticks.length, 10);
	}
});
test('Detailed month uses five-day ticks even when crossing a year boundary', () => {
	const w = window77(birth + 365, birth, 30, birth + 400);
	assert.equal(w.ticks.length, 6);
	assert.match(w.ticks[0].label, /Dec/);
	assert.match(w.ticks.at(-1).label, /Jan/);
	assert.equal(w.ticks[1].t - w.ticks[0].t, 5);
});
