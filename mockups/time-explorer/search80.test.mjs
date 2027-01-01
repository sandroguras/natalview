import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { election80 } from './election80.mjs';
import { interval80, describe80, tropical80 } from './search80.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const position = (t, i) => tropical80(sw, t, i);
const start = 2451545,
	end = start + 90;
async function scan(conditions, check, step) {
	const windows = await election80({ start, end, conditions, position });
	assert.ok(windows.length);
	for (let t = start; t < end; t += step)
		assert.equal(
			windows.some((w) => w.start <= t && t < w.end),
			check(t)
		);
	const d = 3 / 86400;
	for (const w of windows) {
		assert.ok(check((w.start + w.end) / 2));
		if (w.start > start) {
			assert.ok(!check(w.start - d));
			assert.ok(check(w.start + d));
		}
		if (w.end < end) {
			assert.ok(check(w.end - d));
			assert.ok(!check(w.end + d));
		}
	}
}
test('Swiss Mercury retrograde intersecting waxing Moon', () =>
	scan(
		[
			{ kind: 'motion', body: 2, retro: true },
			{ kind: 'phase', waxing: true }
		],
		(t) => position(t, 2).speed < 0 && (position(t, 1).lon - position(t, 0).lon + 360) % 360 < 180,
		1 / 48
	));
test('Swiss narrow applying and separating lunar squares in one sign', () =>
	scan(
		[
			{ kind: 'sign', body: 1, sign: 0 },
			{ kind: 'aspect', body: 1, other: 0, angle: 90, orb: 0.1 }
		],
		(t) => {
			const m = position(t, 1).lon;
			return m < 30 && Math.abs(Math.abs(((m - position(t, 0).lon + 540) % 360) - 180) - 90) < 0.1;
		},
		1 / 240
	));
test('window presentation preserves seconds and aspect tolerance', () => {
	assert.deepEqual(interval80({ start, end: start + 42 / 86400 }), [
		'2000-01-01 12:00:00',
		'2000-01-01 12:00:42',
		'42s'
	]);
	assert.equal(
		describe80({ kind: 'aspect', body: 0, other: 1, angle: 90, orb: 0.1 }, ['Sun', 'Moon']),
		'Sun 90° Moon ±0.1°'
	);
});
