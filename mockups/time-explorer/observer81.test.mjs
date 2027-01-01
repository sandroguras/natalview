import { tropical80 } from './search80.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { observer81, constraint81, search81 } from './observer81.mjs';
import { election80 } from './election80.mjs';
import { local81 } from './local81.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const start = 2451545;
const sun = { kind: 'horizon', body: 0, above: true };
const moon = { kind: 'house', body: 1, house: 10 };
test('location required only by local conditions', () => {
	for (const v of ['', null, undefined, ' ', NaN, 91, Infinity]) assert.equal(observer81(v, 0), null);
	assert.equal(observer81(0, 181), null);
	assert.deepEqual(observer81('0', 0), [0, 0, 0]);
	assert.equal(constraint81([{ kind: 'phase', waxing: true }], null), '');
	assert.match(constraint81([sun], null), /coordinates/);
	assert.match(constraint81([moon], observer81(-60.01, 34)), /60°/);
	assert.equal(constraint81([moon], observer81(60, 34)), '');
});
async function scan(conditions, geo, days = 7) {
	const end = start + days;
	const progress = [];
	const hits = await search81({
		sw,
		geo,
		start,
		end,
		conditions,
		position: (t, id) => tropical80(sw, t, id),
		cancelled: () => false,
		progress: (f) => progress.push(f),
		election: election80,
		localSearch: local81
	});
	const check = (t) =>
		conditions.every((c) => {
			if (c.kind === 'house') {
				const cusp = sw.houses_ex(t, 2, geo[1], geo[0], 'W').cusps[c.house];
				return (sw.calc_ut(t, c.body, 2)[0] - cusp + 360) % 360 < 30;
			}
			if (c.kind === 'phase')
				return (sw.calc_ut(t, 1, 2)[0] - sw.calc_ut(t, 0, 2)[0] + 360) % 360 < 180 === c.waxing;
			return sw.azalt(t, 1, geo, 0, 15, sw.calc_ut(t, c.body, 2050)).trueAltitude > 0 === c.above;
		});
	for (let k = 0; k < days * 480; k++) {
		const t = start + k / 480;
		assert.equal(
			hits.some((w) => t >= w.start && t < w.end),
			check(t)
		);
	}
	const d = 2 / 86400;
	for (const w of hits) {
		assert.ok(check((w.start + w.end) / 2));
		if (w.start > start) {
			assert.equal(check(w.start - d), false);
			assert.ok(check(w.start + d));
		}
		if (w.end < end) {
			assert.ok(check(w.end - d));
			assert.equal(check(w.end + d), false);
		}
	}
	assert.ok(progress.every((v, i) => v >= 0 && v <= 1 && (!i || v >= progress[i - 1])));
	return hits;
}
test('equatorial coordinates independently confirm sunrise and sunset', async () => {
	assert.equal((await scan([sun], [0, 51.5, 0])).length, 8);
});
test('whole-sign cusp matches across time and sign boundaries', async () => {
	assert.ok((await scan([moon], [151, -33, 0])).length >= 6);
});
test('mixed phase, daylight and whole-sign windows agree with direct samples', async () => {
	assert.ok((await scan([sun, moon, { kind: 'phase', waxing: true }], [-74, 40, 0], 22)).length);
});
test('polar night and polar day', async () => {
	assert.deepEqual(await scan([sun], [15, 80, 0], 1), []);
	assert.deepEqual(await scan([sun], [15, -80, 0], 1), [{ start, end: start + 1 }]);
});
test('annual local search yields and honors cancellation during refinement', async () => {
	let aborted = false;
	const timer = setTimeout(() => (aborted = true), 0);
	try {
		await assert.rejects(
			search81({
				sw,
				geo: [0, 60, 0],
				start,
				end: start + 365,
				conditions: [moon, sun],
				cancelled: () => aborted,
				progress: () => {},
				localSearch: local81
			}),
			{ name: 'AbortError' }
		);
	} finally {
		clearTimeout(timer);
	}
});
test('western longitude and northern winter, near latitude limit', async () => {
	const hits = await scan(
		[
			{ kind: 'house', body: 0, house: 1 },
			{ kind: 'horizon', body: 1, above: false }
		],
		[-125, 60, 0],
		10
	);
	assert.ok(hits.length);
});
