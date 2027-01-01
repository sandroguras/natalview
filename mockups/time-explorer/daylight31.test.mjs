import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { domePoint31 } from './daylight31.mjs';
import { sunYear31 } from './sunYear31.mjs';

test('dome keeps the zenith fixed through rotation and puts east opposite west', () => {
	for (const roll of [0, 90, 180, 220]) {
		const [x, y] = domePoint31(0, 90, roll, 60);
		assert.ok(Math.abs(x) < 1e-10 && Math.abs(y + 0.5) < 1e-10);
		const a = domePoint31(90, 0, roll, 30),
			b = domePoint31(270, 0, roll, 30);
		assert.ok(a.every((v, i) => Math.abs(v + b[i]) < 1e-10));
	}
});

test('Swiss event times match the solar horizon at Greenwich, with polar seasons at 78 degrees', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	for (const lat of [51.5, 78]) {
		const geo = [0, lat, 0];
		const alt = (t) => sw.azalt(t, 0, geo, 0, 15, sw.calc_ut(t, 0, 2)).trueAltitude;
		const days = sunYear31(
			2024,
			lat,
			0,
			'Europe/London',
			(t, f) => sw.rise_trans(t, 0, '', 2, f, geo, 0, 15)?.[0],
			alt
		);
		assert.equal(days.length, 366);
		const june = days.find((d) => d.date === '2024-06-21'),
			dec = days.find((d) => d.date === '2024-12-21');
		if (lat === 78) {
			assert.equal(june.daylight, 24);
			assert.equal(dec.daylight, 0);
			assert.equal(dec.rise, null);
		} else {
			assert.ok(june.daylight > 16 && june.daylight < 17);
			assert.ok(dec.daylight > 7 && dec.daylight < 8);
			for (const d of days) {
				assert.ok(d.rise < d.set);
				assert.ok(Math.abs(alt(d.rise) + 0.833) < 0.1);
				assert.ok(Math.abs(alt(d.set) + 0.833) < 0.1);
			}
		}
	}
});
