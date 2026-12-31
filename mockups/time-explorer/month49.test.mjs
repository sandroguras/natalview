import test from 'node:test';
import assert from 'node:assert/strict';
import Swiss from 'swisseph-wasm';
import { month49, sample49 } from './month49.mjs';
import { phases } from './celestial.mjs';
const jd = (iso) => Date.parse(iso + 'Z') / 86400000 + 2440587.5;
const sw = new Swiss();
await sw.initSwissEph();
function position(t, i) {
	const [lon, , , speed] = sw.calc_ut(t, i, 258);
	return { lon, speed };
}
test('month stepping preserves UTC time, clamping leap day and rolling the year', () => {
	const dec = jd('2026-12-31T23:50');
	assert.equal(month49(dec, 1).target, jd('2027-01-31T23:50'));
	assert.equal(month49(dec, 2).target, jd('2027-02-28T23:50'));
	assert.equal(month49(dec, 14).target, jd('2028-02-29T23:50'));
	assert.equal(month49(dec, -1).target, jd('2026-11-30T23:50'));
});
test('January 2027 matches the three reference events and direction of Mars', () => {
	const period = month49(jd('2027-01-01T00:00'));
	const { tracks, events, ingresses } = sample49(period, position, phases);
	assert.equal(tracks.length, 10);
	assert.ok(tracks.every((track) => track.length === 125));
	assert.deepEqual(
		events.map((e) => [Math.floor(e.jd - period.start) + 1, e.body, e.type]),
		[
			[7, 1, 'New moon'],
			[10, 4, 'retrograde'],
			[22, 1, 'Full moon']
		]
	);
	assert.ok(position(events[1].jd - 0.001, 4).speed > 0);
	assert.ok(position(events[1].jd + 0.001, 4).speed < 0);
	assert.ok(ingresses.length > 12);
	for (const { body, jd: t, sign } of ingresses) {
		assert.notEqual(Math.floor(position(t - 0.0001, body).lon / 30), sign);
		assert.equal(Math.floor(position(t + 0.0001, body).lon / 30), sign);
	}
});
test('adjacent months share endpoints, with no duplicated rows in a leap month', () => {
	const t = jd('2028-02-29T00:00');
	const feb = sample49(month49(t), position, phases);
	const march = sample49(month49(t, 1), position, phases);
	assert.equal(feb.days, 29);
	assert.deepEqual(
		feb.tracks.map((t) => t.at(-1)),
		march.tracks.map((t) => t[0])
	);
	for (const e of [...feb.events, ...feb.ingresses]) assert.ok(e.jd >= feb.start && e.jd < feb.end);
});
test('a brief ingress reversing within the same six-hour sample is counted twice', () => {
	const { ingresses } = sample49(
		{ start: 0, end: 1, days: 1 },
		(t, i) => (i === 2 ? { lon: 30.0025 - (t - 0.125) ** 2, speed: -2 * (t - 0.125) } : { lon: 10, speed: 0 }),
		() => []
	);
	assert.deepEqual(
		ingresses.map((e) => e.sign),
		[1, 0]
	);
	assert.ok(Math.abs(ingresses[0].jd - 0.075) < 1e-6);
	assert.ok(Math.abs(ingresses[1].jd - 0.175) < 1e-6);
});
