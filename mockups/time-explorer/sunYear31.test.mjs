// sunYear31.test.mjs
// Run: node --test sunYear31.test.mjs (written without being executed)
import test from 'node:test';
import assert from 'node:assert/strict';
import { sunYear31 } from './sunYear31.mjs';

const jd = (iso) => Date.parse(iso) / 864e5 + 2440587.5;
const near = (actual, expected) =>
	assert.ok(Math.abs(actual - expected) < 1e-5, `${actual} is not close to ${expected}`);
const nearBands = (actual, expected) => {
	assert.equal(actual.length, expected.length);
	expected.forEach((band, i) => band.forEach((hour, j) => near(actual[i][j], hour)));
};
const find = (days, date) => days.find((day) => day.date === date);
const none = () => null;
const high = () => 10;
const low = () => -10;

// Synthetic sun that rises and sets at the same UTC hours every day.
function daily(riseUtc, setUtc) {
	const next = (t, flag) => {
		next.calls++;
		let event = Math.floor(t - 0.5) + 0.5 + (flag === 1 ? riseUtc : setUtc) / 24;
		while (event <= t) event++;
		return event;
	};
	next.calls = 0;
	return next;
}

test('New York DST shifts clock hours and noon, not elapsed daylight', () => {
	const next = daily(11, 23);
	const days = sunYear31(2026, 40.7, -74, 'America/New_York', next, high);
	assert.equal(days.length, 365);
	for (const [date, rise, set, noon] of [
		['2026-03-07', 6, 18, '2026-03-07T17:00Z'],
		['2026-03-08', 7, 19, '2026-03-08T16:00Z'],
		['2026-10-31', 7, 19, '2026-10-31T16:00Z'],
		['2026-11-01', 6, 18, '2026-11-01T17:00Z']
	]) {
		const day = find(days, date);
		near(day.riseHour, rise);
		near(day.setHour, set);
		near(day.noon, jd(noon));
		near(day.daylight, 12);
		nearBands(day.bands, [[rise, set]]);
	}
	assert.ok(next.calls <= 740, `${next.calls} calls`);
});

test('continuous sunlight has 23 and 25 elapsed hours on DST days', () => {
	const days = sunYear31(2026, 40.7, -74, 'America/New_York', none, high);
	for (const [date, hours] of [
		['2026-03-08', 23],
		['2026-11-01', 25],
		['2026-06-01', 24]
	]) {
		near(find(days, date).daylight, hours);
		nearBands(find(days, date).bands, [[0, 24]]);
	}
});

test('a sunset inside the repeated hour keeps the whole lit clock hour', () => {
	const next = daily(8, 6 + 1 / 6);
	const day = find(sunYear31(2026, 40.7, -74, 'America/New_York', next, high), '2026-11-01');
	near(day.setHour, 1 + 1 / 6);
	near(day.daylight, 23 + 1 / 6);
	nearBands(day.bands, [
		[0, 2],
		[3, 24]
	]);
});

test('polar day and polar night have no events', () => {
	for (const [altitude, hours, bands] of [
		[high, 24, [[0, 24]]],
		[low, 0, []]
	]) {
		const days = sunYear31(2026, 80, 15, 'UTC', none, altitude);
		assert.equal(days.length, 365);
		for (const day of days) {
			assert.equal(day.rise, null);
			assert.equal(day.set, null);
			assert.equal(day.riseHour, null);
			assert.equal(day.setHour, null);
			near(day.daylight, hours);
			nearBands(day.bands, bands);
		}
	}
});

test('a single yearly sunrise separates polar night from polar day', () => {
	const rise = jd('2026-03-20T12:00Z');
	const next = (t, flag) => (flag === 1 && t < rise ? rise : null);
	const days = sunYear31(2026, 90, 0, 'UTC', next, (t) => (t < rise ? -5 : 5));
	nearBands(find(days, '2026-03-19').bands, []);
	nearBands(find(days, '2026-03-20').bands, [[12, 24]]);
	nearBands(find(days, '2026-03-21').bands, [[0, 24]]);
});

test('sunlight spanning midnight gives two bands', () => {
	const days = sunYear31(2026, 65, 0, 'UTC', daily(3, 1), high);
	for (const day of [days[0], days[180], days.at(-1)]) {
		near(day.riseHour, 3);
		near(day.setHour, 1);
		near(day.daylight, 22);
		nearBands(day.bands, [
			[0, 1],
			[3, 24]
		]);
	}
});

test('leap years follow the Gregorian rule', () => {
	const leap = sunYear31(2028, 0, 0, 'UTC', none, low);
	assert.equal(leap.length, 366);
	assert.ok(find(leap, '2028-02-29'));
	assert.equal(leap.at(-1).date, '2028-12-31');
	assert.equal(sunYear31(2100, 0, 0, 'UTC', none, low).length, 365);
});

test('handles a missing midnight and a skipped date', () => {
	const brazil = sunYear31(2018, -23.5, -46.6, 'America/Sao_Paulo', none, high);
	near(find(brazil, '2018-11-04').daylight, 23);
	nearBands(find(brazil, '2018-11-04').bands, [[1, 24]]);
	const samoa = sunYear31(2011, -13.8, -171.8, 'Pacific/Apia', none, high);
	assert.equal(samoa.length, 364);
	assert.equal(find(samoa, '2011-12-30'), undefined);
});

test('missing place and invalid inputs return an empty array without calculations', () => {
	const fail = () => assert.fail('must not be called');
	const valid = [2026, 40, -74, 'UTC', fail, fail];
	for (const [position, value] of [
		[0, 2026.5],
		[0, NaN],
		[0, 0],
		[1, null],
		[1, 91],
		[2, undefined],
		[2, -181],
		[3, undefined],
		[3, ''],
		[3, 'Not/AZone'],
		[4, null],
		[5, null]
	]) {
		const args = [...valid];
		args[position] = value;
		assert.deepEqual(sunYear31(...args), []);
	}
});
