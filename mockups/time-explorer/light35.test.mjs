import assert from 'node:assert/strict';
import { test } from 'node:test';
import Swiss from 'swisseph-wasm';
import { light35, crossing35, solarEvents35 } from './light35.mjs';
import { horizontal16 } from './traditions.mjs';

test('the London sample matches the reference sky, daylight distance and shadow', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const geo = [-0.12812882, 51.50813645, 0],
		t = 2451545;
	const bodies = horizontal16(sw, t, geo);
	assert.deepEqual(
		bodies.filter((b) => b.alt >= 0).map((b) => b.i),
		[0, 1, 2, 3, 4, 7, 8, 9]
	);
	const { km, shadow, direction, stage } = light35(bodies[0]);
	assert.equal(stage, 'Daylight');
	assert.equal(Math.round(km / 10) * 10, 1720);
	assert.equal(Math.round(shadow * 10), 36);
	assert.equal(direction, 'N');
	const { previous, next } = solarEvents35(t, (j, f) => sw.rise_trans(j, 0, '', 2, f, geo, 0, 15)?.[0]);
	assert.equal(previous.flag, 1);
	assert.equal(Math.round((t - previous.at) * 1440), 234);
	assert.equal(next.flag, 2);
	assert.equal(Math.round((next.at - t) * 1440), 241);
	for (const b of bodies) {
		const altitude = (j) => sw.azalt(j, 0, geo, 0, 15, sw.calc_ut(j, b.i, 2)).trueAltitude;
		const crossing = crossing35(t, altitude);
		assert.ok(crossing.at > t && crossing.at < t + 1);
		assert.equal(crossing.rise, b.alt < 0);
		assert.ok(Math.abs(altitude(crossing.at)) < 0.00001);
		assert.equal(altitude(crossing.at + 1 / 86400) >= 0, crossing.rise);
		if (b.i === 0) assert.ok(crossing.at < next.at);
	}
});
test('twilight boundaries and opposite hemispheres', () => {
	for (const [alt, stage] of [
		[0, 'Daylight'],
		[-6, 'Civil twilight'],
		[-12, 'Nautical twilight'],
		[-18, 'Astronomical twilight'],
		[-19, 'Night']
	]) {
		const item = light35({ az: 180, alt });
		assert.equal(item.stage, stage);
		assert.equal(item.shadow, null);
		assert.equal(item.km, light35({ az: 0, alt: -alt }).km);
	}
	assert.equal(light35({ alt: 45, az: 90 }).direction, 'W');
	assert.equal(light35({ alt: NaN, az: 0 }), null);
});
test('missing events do not produce a fake crossing', () => {
	assert.equal(
		crossing35(0, () => 50),
		null
	);
	assert.equal(
		crossing35(0, () => -4),
		null
	);
	assert.equal(
		crossing35(0, () => NaN),
		null
	);
	assert.deepEqual(
		solarEvents35(0, () => null),
		{ previous: undefined, next: undefined }
	);
});
test('grazing crossings within one sample and tangency', () => {
	for (const direction of [1, -1])
		for (const minutes of [2, 7, 25, 35]) {
			const altitude = (t) => (direction * ((t * 1440 - minutes) ** 2 - 1)) / 100;
			const result = crossing35(0, altitude);
			assert.ok(Math.abs(result.at * 1440 - (minutes - 1)) < 0.0001);
			assert.equal(result.rise, direction === -1);
		}
	assert.equal(
		crossing35(0, (t) => (-1 * (t * 1440 - 20) ** 2) / 100),
		null
	);
});
