import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bounds60, earth60, series60, site60 } from './ground60.mjs';
import { civil22 } from './almanac22.mjs';
const near = (a, b, t = 1e-8) => assert.ok(Math.abs(a - b) < t, a + ' differs from ' + b);
test('inverse cube scaling and quadrupole symmetry', () => {
	const mock = (r) => ({ sidtime: () => 0, calc_ut: () => [0, 0, r] });
	const along = earth60(mock(1), 0, site60(0, 0));
	near(along.sun.value, along.sun.amplitude);
	near(along.sun.value, earth60(mock(1), 0, site60(0, 180)).sun.value);
	near(along.sun.value, earth60(mock(1), 0, site60(0, 90)).sun.value * -2);
	near(along.sun.value, earth60(mock(2), 0, site60(0, 0)).sun.value * 8);
	near(site60(0, 0).offset, -6.0325);
	near(site60(90, 0).offset, 12.05);
});
test('local days span both daylight transitions and a skipped midnight', () => {
	for (const [date, zone, hours] of [
		['2026-03-08', 'America/New_York', 23],
		['2026-11-01', 'America/New_York', 25],
		['2018-11-04', 'America/Sao_Paulo', 23],
		['2026-01-01', 'Asia/Kathmandu', 24]
	]) {
		const d = bounds60(Date.parse(date + 'T12:00Z'), zone, civil22);
		assert.equal(d.hours, hours);
		assert.equal(civil22(d.start, zone), date);
		assert.notEqual(civil22(d.start - 1, zone), date);
		assert.equal(civil22(d.end - 1, zone), date);
		assert.notEqual(civil22(d.end, zone), date);
	}
});
test('J2000 London day, components, and refined extrema against a minute scan', async () => {
	const { default: Swiss } = await import(process.cwd() + '/node_modules/swisseph-wasm/src/swisseph.js');
	const sw = new Swiss();
	await sw.initSwissEph();
	const d = bounds60(946728000000, 'Europe/London', civil22);
	const s = series60(sw, d, 51.5074, -0.1278);
	assert.equal(s.msAt(720), 946728000000);
	const q = s.at(720);
	near(q.total, -7.701, 0.01);
	near(q.total, q.sun.value + q.moon.value + q.offset);
	const scan = Array.from({ length: 1440 }, (_, i) => s.at(i));
	for (const mode of ['sun', 'moon', 'total']) {
		const values = scan.map((v) => (mode === 'total' ? v.total : v[mode].value));
		const { high, low } = s.extrema[mode];
		assert.ok(high.value >= Math.max(...values) - 1e-5);
		assert.ok(low.value <= Math.min(...values) + 1e-5);
		assert.ok(high.minute < 1440 && low.minute < 1440);
	}
});
