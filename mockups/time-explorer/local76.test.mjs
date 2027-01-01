import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { crossing35 } from './light35.mjs';
import { sky76, events76, horizontal76, bearing76 } from './local76.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const geo = [0, 51.5, 0],
	birth = 2451545,
	t = birth + 90;
const { marks, belt, stars } = sky76(sw, t, birth, geo, [{ lon: 0, lat: 0, mag: 1 }]);
test('Local sky joins the belt and projects stellar magnitude', () => {
	assert.equal(marks.length, 22);
	assert.ok(Math.abs(belt[0].alt - belt[360].alt) < 1e-8);
	assert.deepEqual(stars[0], { ...belt[0], mag: 1 });
	assert.equal(bearing76(marks[0].az), 'S');
	assert.equal(bearing76(-1), 'N');
	assert.ok(marks[0].alt > marks[10].alt);
});
test('Birth angles and Moon use natal degrees on the ecliptic', () => {
	const natal = sky76(sw, birth, birth, geo, []).marks;
	assert.ok(Math.abs(natal[20].alt) < 0.01);
	assert.ok(Math.abs(natal[21].az - 180) < 0.01);
	assert.equal(natal[11].lat, 0);
	assert.equal(marks[11].lon, natal[1].lon);
});
test('Geometric crossings follow moving bodies and fixed degrees', () => {
	for (const i of [0, 1, 11, 20, 21]) {
		const m = marks[i],
			events = events76(sw, t, geo, m, crossing35);
		assert.equal(events.length, 2);
		assert.ok(events[1].at > events[0].at);
		for (const { at, rise } of events) {
			const [lon, lat] = m.natal ? [m.lon, 0] : sw.calc_ut(at, i, 2);
			const { alt, az } = horizontal76(sw, at, geo, lon, lat);
			assert.ok(Math.abs(alt) < 0.00001);
			assert.equal(az < 180, rise);
		}
	}
});
test('Polar summer has no invented sunset', () => {
	assert.deepEqual(events76(sw, birth + 172, [0, 85, 0], marks[0], crossing35), []);
});
