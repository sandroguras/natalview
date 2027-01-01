import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { helio53, solarDay53, twilight53, months53, plume53, moonless53, smooth53 } from './twilight53.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const geo = [0, 51.5, 0],
	day = 2451544.5;
test('Sirius first dawn and last dusk have distinct, ordered windows and two-hour trails', () => {
	for (const evening of [true, false]) {
		const q = helio53(sw, day, geo, { id: 'alCMa' }, evening);
		assert.ok(q.start < q.peak && q.peak < q.end);
		assert.equal(q.trail.length, 25);
		assert.equal(q.trail[12], q.source);
		assert.equal(q.trail[0].alt > q.trail.at(-1).alt, evening);
		assert.ok(Math.abs(q.peak - (evening ? 2451665.33574 : 2451783.68465)) < 0.001);
		const next = helio53(sw, q.end + 1, geo, { id: 'alCMa' }, evening);
		assert.ok(next.peak > q.peak + 350);
	}
	assert.equal(helio53(sw, day, geo, { id: 'alLyr' }), null);
});
test('London astronomical dawn peaks in October, with midsummer gaps', () => {
	const { months, best } = months53(sw, 2000, geo, false, 18);
	assert.equal(months[9], best);
	assert.equal(months[5], null);
	assert.equal(Math.round(best.angle), 62);
	assert.equal(Math.round(best.sun.alt), -18);
	const points = plume53(sw, best, geo, false);
	assert.equal(points.length, 61);
	assert.deepEqual(points[60], best.tip);
	assert.deepEqual(points[0], best.sun);
	const clear = moonless53(sw, day, geo, false, 18);
	assert.ok(clear.day > day && clear.day <= day + 31 && clear.moon.alt < -1);
});
test('morning and evening stay on the requested local solar date across the dateline', () => {
	for (const lng of [-179, 179]) {
		const start = solarDay53(2451545, lng);
		for (const evening of [true, false]) {
			const q = twilight53(sw, start, [lng, 0, 0], evening, 12);
			assert.ok(q.t >= start && q.t < start + 1);
			assert.equal(q.t >= start + 0.5, evening);
			assert.ok(Math.abs(q.sun.alt + 12) < 0.02);
		}
	}
	assert.equal(twilight53(sw, day, [0, 89, 0], false, 18), null);
});
test('manual camera motion bypasses animation and settles at the exact target', () => {
	const target = { roll: 15, tilt: 45, range: 1e8 },
		frames = [];
	smooth53({}, null, target, (v) => frames.push(v), false)();
	assert.deepEqual(frames, [target]);
});
test('camera crosses north by the shortest arc and interpolates exponential distances', (t) => {
	let tick,
		handle = 0,
		removed;
	t.mock.method(performance, 'now', () => 100);
	const original = Object.getOwnPropertyDescriptors(globalThis);
	t.after(() => {
		for (const key of ['requestAnimationFrame', 'cancelAnimationFrame']) {
			if (original[key]) Object.defineProperty(globalThis, key, original[key]);
			else delete globalThis[key];
		}
	});
	globalThis.requestAnimationFrame = (cb) => {
		tick = cb;
		return ++handle;
	};
	globalThis.cancelAnimationFrame = (h) => {
		removed = h;
	};
	const frames = [],
		target = { roll: 10, tilt: 30, range: 10000 };
	const cancel = smooth53({ isConnected: true }, { roll: 350, tilt: 20, range: 1 }, target, (q) => frames.push(q));
	tick(310);
	assert.deepEqual(frames[0], { roll: 360, tilt: 25, range: 100 });
	tick(520);
	assert.equal(frames[1], target);
	cancel();
	assert.equal(removed, handle);
});
