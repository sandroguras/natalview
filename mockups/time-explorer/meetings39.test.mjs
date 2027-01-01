import { test } from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { findEvents } from './explorer-events.mjs';
import { meetings39, paths39, narrow39, solar39 } from './meetings39.mjs';
import { arc39 } from './align39.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const position = (t, i) => {
	const a = sw.calc_ut(t, i, 258);
	return { lon: a[0], speed: a[3] };
};
const lo = 2378862,
	hi = 2596900;
test('Jupiter and Saturn meet once in 2000 and three times around 1981', () => {
	const { groups } = meetings39(2451545, lo, hi, position, findEvents, sw.planetaryEvents);
	const index = groups.findIndex((g) => g[0].jd > 2451500);
	assert.equal(groups[index - 1].length, 3);
	assert.equal(groups[index].length, 1);
	const event = groups[index][0];
	assert.ok(Math.abs(event.jd - 2451693.16936) < 1e-4);
	assert.equal(Math.floor(event.lon * 60), 52 * 60 + 43);
	for (const group of groups) {
		const path = paths39(group, position, lo, hi);
		for (const e of group) {
			assert.ok(e.jd >= path.start && e.jd <= path.end);
			assert.ok(Math.abs(position(e.jd, 5).lon - position(e.jd, 6).lon) < 1e-5);
		}
		for (const [j, r] of path.rows.entries())
			if (j) assert.ok(r.pair.every((lon, k) => Math.abs(lon - path.rows[j - 1].pair[k]) < 1));
	}
});
test('seven planets occupy 223 degrees at J2000', () => {
	const planets = solar39(sw, 2451545);
	assert.equal(planets.length, 7);
	assert.ok(Math.abs(arc39(planets).span - 223.118) < 0.001);
});
test('cooperative alignment search includes endpoints and refines a cusp within the period', () => {
	for (const min of [0, 82.71, 100]) {
		const job = narrow39(0, 100, (t, i) => (i === 2 ? Math.abs(t - min) : 0), arc39);
		let r = job.next(),
			count = 0;
		while (!r.done) {
			count++;
			r = job.next();
		}
		assert.equal(count, 4);
		assert.ok(Math.abs(r.value.jd - min) < 0.0001);
	}
});
test('first century search reproduces May 2024 grouping for the sample chart', () => {
	const search = narrow39(2451545, 2488070, (t, i) => sw.calc_ut(t, i, 26)[0], arc39);
	let result = search.next();
	while (!result.done) result = search.next();
	const { jd, span } = result.value;
	assert.equal(new Date((jd - 2440587.5) * 86400000).toISOString().slice(0, 10), '2024-05-27');
	assert.ok(Math.abs(span - 78.18) < 0.01);
});

test('Phase 15 retains the extended meeting search and resolves planetary occultations', () => {
	const api = sw.planetaryEvents;
	assert.equal(api.meetings(2400000, 2410000), null);
	assert.equal(api.conjunctions(5, 6, 2458849.5, 2462502.5).length, 1);
	const mars = api.occultations(4, 2458849.5, 2462502.5);
	assert.equal(mars.length, 28);
	assert.ok(Math.abs(mars[0].jdTT - 2458898.059405) < 0.0001);
	const [overlap] = api.mutualOccultations(3, 5, 2475611, 2475613);
	assert.equal(overlap.foreground, 3);
	assert.ok(Math.abs(overlap.jdTT - 2475612.03167) < 0.0001);
});
