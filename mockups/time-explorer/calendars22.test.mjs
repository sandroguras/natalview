// calendars22.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { calendars22, dates22, month22 } from './calendars22.mjs';

const at = (iso) => Date.parse(iso);
const isoOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const textOf = (ms, zone, id) => dates22(ms, zone).find((entry) => entry.id === id).text;

test('lists distinct calendars that Intl resolves', () => {
	const ids = calendars22.map(({ id }) => id);
	assert.equal(new Set(ids).size, ids.length);
	for (const id of [
		'gregory',
		'chinese',
		'hebrew',
		'islamic-civil',
		'persian',
		'indian',
		'buddhist',
		'coptic',
		'ethiopic',
		'japanese',
		'roc'
	])
		assert.ok(ids.includes(id), id);
	for (const id of ids) {
		assert.equal(new Intl.DateTimeFormat(`en-u-ca-${id}`).resolvedOptions().calendar, id);
	}
});

test('dates22 follows the local date and includes years and eras', () => {
	const newYear = at('2024-01-01T02:00:00Z');
	assert.equal(textOf(newYear, 'America/New_York', 'gregory'), 'December 31, 2023');
	assert.equal(textOf(newYear, 'Asia/Tokyo', 'gregory'), 'January 1, 2024');
	const lunar = at('2024-02-09T17:00:00Z');
	assert.match(textOf(lunar, 'Asia/Shanghai', 'chinese'), /2024/);
	assert.match(textOf(lunar, 'America/New_York', 'chinese'), /2023/);
	assert.match(textOf(lunar, 'UTC', 'japanese'), /Reiwa/);
	assert.match(textOf(lunar, 'UTC', 'buddhist'), /2567/);
	const all = dates22(lunar, 'UTC');
	assert.deepEqual(
		all.map(({ id, name }) => ({ id, name })),
		[...calendars22]
	);
	assert.ok(all.every(({ text }) => text.length > 0 && !/ERA\d/.test(text)));
});

test('month22 uses the local month at a zone edge and rolls over the year', () => {
	const ms = at('2024-01-01T02:00:00Z');
	const month = month22(ms, 'America/New_York', 'gregory');
	assert.equal(month.title, 'December 2023');
	assert.equal(month.next, at('2024-01-01T17:00:00Z'));
	assert.equal(month22(ms, 'Asia/Tokyo', 'gregory').title, 'January 2024');
});

test('days stay at local noon across DST', () => {
	const month = month22(at('2024-03-20T12:00:00Z'), 'America/New_York', 'gregory');
	assert.equal(month.days.length, 31);
	assert.deepEqual(month.days[0], {
		ms: at('2024-03-01T17:00:00Z'),
		day: 1,
		weekday: 5,
		iso: '2024-03-01'
	});
	assert.equal(month.days[8].ms, at('2024-03-09T17:00:00Z'));
	assert.equal(month.days[9].ms, at('2024-03-10T16:00:00Z'));
	assert.equal(month.prev, at('2024-02-01T17:00:00Z'));
	assert.equal(month.next, at('2024-04-01T16:00:00Z'));
});

test('Chinese leap month is separate from the regular month', () => {
	const month = month22(at('2025-08-01T04:00:00Z'), 'Asia/Shanghai', 'chinese');
	assert.match(month.title, /leap/i);
	assert.match(month.title, /2025/);
	assert.equal(month.days.length, 29);
	assert.equal(month.days[0].iso, '2025-07-25');
	assert.equal(isoOf(month.prev), '2025-06-25');
	assert.equal(isoOf(month.next), '2025-08-23');
});

test('Hebrew Adar I and the short Coptic month have correct bounds', () => {
	const adar = month22(at('2024-02-20T12:00:00Z'), 'UTC', 'hebrew');
	assert.match(adar.title, /Adar I\b/);
	assert.equal(adar.days.length, 30);
	assert.deepEqual([adar.prev, adar.next].map(isoOf), ['2024-01-11', '2024-03-11']);
	const coptic = month22(at('2023-09-08T12:00:00Z'), 'UTC', 'coptic');
	assert.equal(coptic.days.length, 6);
	assert.deepEqual([coptic.prev, coptic.next].map(isoOf), ['2023-08-07', '2023-09-12']);
});

test('a civil day skipped by the zone is omitted', () => {
	const month = month22(at('2011-12-15T12:00:00Z'), 'Pacific/Apia', 'gregory');
	assert.equal(month.days.length, 30);
	assert.deepEqual(
		month.days.slice(-2).map(({ day }) => day),
		[29, 31]
	);
	assert.equal(month.days.at(-1).weekday, 6);
	assert.equal(month.next, at('2011-12-31T22:00:00Z'));
});

test('a Japanese era change does not split the month', () => {
	const month = month22(at('1989-01-20T03:00:00Z'), 'Asia/Tokyo', 'japanese');
	assert.equal(month.days.length, 31);
	assert.match(month.title, /Heisei/);
});

test('every calendar navigates forward and back', () => {
	const ms = at('2024-02-29T12:00:00Z');
	for (const { id } of calendars22) {
		const month = month22(ms, 'UTC', id);
		assert.ok(
			month.days.some(({ iso }) => iso === '2024-02-29'),
			id
		);
		assert.equal(month22(month.next, 'UTC', id).prev, month.days[0].ms, id);
		assert.equal(month22(month.prev, 'UTC', id).next, month.days[0].ms, id);
	}
});

test('invalid input throws RangeError', () => {
	for (const ms of [NaN, Infinity, '0', null, undefined, 8.64e15]) {
		assert.throws(() => dates22(ms, 'UTC'), RangeError);
		assert.throws(() => month22(ms, 'UTC', 'gregory'), RangeError);
	}
	for (const zone of ['Mars/Olympus', '', null, undefined]) {
		assert.throws(() => dates22(0, zone), RangeError);
		assert.throws(() => month22(0, zone, 'gregory'), RangeError);
	}
	for (const id of ['nope', 'toString', '', undefined]) {
		assert.throws(() => month22(0, 'UTC', id), RangeError);
	}
});
