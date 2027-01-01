import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { next41 } from './seasons41.mjs';
import { distance13 } from './exploration.mjs';
import { roads54, personal54, filter54 } from './roads54.mjs';
const sw = new Swiss();
await sw.initSwissEph();
const epoch = 2451545,
	geo = [-0.128, 51.508],
	end = epoch + 365.25 * 30;
const events = personal54([...roads54(sw, epoch, end, geo, next41, distance13)], [{ name: 'Sun', lon: 280.37 }], 3);
test('three decades starting at J2000 include solar and lunar maxima in chronological order', () => {
	assert.equal(events.length, 137);
	assert.ok(events.every((e, i) => e.jd >= epoch && e.jd <= end && (!i || events[i - 1].jd < e.jd)));
	assert.ok(events.every((e) => (e.lunar ? e.km === null && e.track.length === 0 : true)));
	assert.equal(filter54(events, 'Central').length, 41);
	assert.ok(filter54(events, 'Lunar', true).every((q) => q.lunar && Math.abs(q.localPeak - q.jd) < 0.6));
	assert.ok(filter54(events, 'Solar', false, true).every((q) => q.contact && !q.lunar));
});
test('London nearest centre line agrees with independent dense sampling for August 2026', () => {
	const nearest = filter54(events, 'Central').sort((a, b) => a.km - b.km)[0];
	assert.equal(Math.floor(nearest.jd), 2461265);
	assert.ok(nearest.coverage > 0.91 && nearest.coverage < 0.92);
	const [a, b] = nearest.central;
	let dense = Infinity;
	for (let i = 1; i < 3000; i++) {
		const { geopos } = sw.sol_eclipse_where(a + ((b - a) * i) / 3000, 2);
		dense = Math.min(dense, distance13(geopos[0], geopos[1], ...geo));
	}
	assert.ok(Math.abs(nearest.km - dense) < 0.1);
	assert.ok(Math.abs(nearest.km - distance13(...nearest.nearest, ...geo)) < 1e-6);
});
test('visibility filters distinguish a central line from local partial visibility', () => {
	const visible = filter54(events, 'All', true);
	assert.equal(visible.length, 61);
	assert.ok(visible.some((q) => q.kind === 'Partial' && !q.lunar));
	assert.ok(events.some((q) => q.km !== null && q.localPeak === null));
});
test('contacts wrap at Aries and respect the angle threshold', () => {
	const rows = personal54(
		[
			{ lon: 359, jd: 1 },
			{ lon: 5, jd: 2 }
		],
		[{ lon: 1, name: 'Moon' }],
		2
	);
	assert.equal(rows[0].hits[0].orb, 2);
	assert.deepEqual(filter54(rows, 'All', false, true), [rows[0]]);
});
