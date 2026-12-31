import assert from 'node:assert/strict';
import { test } from 'node:test';
import Swiss from 'swisseph-wasm';
import { return30 } from './returns30.mjs';
import { findEvents } from './explorer-events.mjs';

test('Swiss returns agree with the independent timeline search on all three J2000 Saturn passes', async () => {
	const sw = new Swiss();
	await sw.initSwissEph();
	const pos = (jd, i) => {
		const v = sw.calc_ut(jd, i, 258);
		return { lon: v[0], speed: v[3] };
	};
	const natal = Array.from({ length: 7 }, (_, i) => pos(2451545, i).lon);
	const start = 2461771.5,
		end = 2462502.5;
	const hits = findEvents(start, end, natal, pos).filter((x) => x.planet === 6 && x.target === 6 && x.angle === 0);
	assert.equal(hits.length, 3);
	for (const dir of [1, -1]) {
		let t = dir === 1 ? start : end;
		for (const hit of dir === 1 ? hits : hits.toReversed()) {
			const crossing = return30(t, 6, natal[6], pos, dir);
			assert.ok(Math.abs(crossing - hit.jd) * 86400 < 1);
			t = crossing + dir / 86400;
		}
	}
	for (let i = 0; i <= 6; i++) {
		const t = return30(2462000, i, natal[i], pos, -1);
		assert.ok(t > 2451544 && t <= 2462000);
		assert.ok(Math.abs(pos(t, i).lon - natal[i]) < 1e-5);
	}
});
