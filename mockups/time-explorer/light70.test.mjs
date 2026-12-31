import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { arc70, light70 } from './light70.mjs';
const signs = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
test('all sampled points lie on the 42 degree circle even across north or the zenith', () => {
	const r = Math.PI / 180;
	for (const a of [-90, -65, -42, -41.99, 0, 20, 41.99, 42, 58, 90]) {
		const arc = arc70(179, a);
		assert.equal(arc.marks.length, Math.abs(a) < 42 ? 4 : 2);
		for (const m of arc.marks.slice(1)) {
			assert.ok(m.az >= 0 && m.az < 360 && Math.abs(m.alt) <= 90);
			const dot =
				Math.sin(m.alt * r) * Math.sin(arc.alt * r) +
				Math.cos(m.alt * r) * Math.cos(arc.alt * r) * Math.cos((m.az - arc.az) * r);
			assert.ok(Math.abs(dot - Math.cos(42 * r)) < 1e-10);
		}
	}
});
test('visibility excludes night and high sun', () => {
	assert.equal(arc70(0, -1).state, 'Sun below horizon');
	assert.equal(arc70(0, 42).state, 'Primary bow below horizon');
	assert.equal(arc70(0, 10).state, 'Primary bow above horizon');
});
test('J2000 London bow, horizon crossings and tropical opposition', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const v = light70(sw, 2451545, [0, 51.5, 0], signs);
	assert.equal(v.marks[0].label, '10° Cancer');
	assert.ok(Math.abs(v.marks[1].alt - 26.536) < 0.01);
	assert.equal(v.marks[2].sign, 'Leo');
	assert.equal(v.marks[3].sign, 'Taurus');
	assert.equal(v.cells.length, 5);
	for (const lat of [-90, -65, 0, 51.5, 90])
		for (const t of [2451545, 2451545.5, 2451750]) {
			const a = light70(sw, t, [0, lat, 0], signs);
			assert.ok(Math.abs(a.marks[0].lon - ((sw.calc_ut(t, 0, 2)[0] + 180) % 360)) < 1e-6);
			assert.ok(a.marks.every((m) => Number.isFinite(m.lon)));
		}
});
