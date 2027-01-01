import assert from 'node:assert/strict';
import { test } from 'node:test';
import { utcForLocal } from './zone.mjs';

const NY = 'America/New_York';

const cases = [
	['ordinary time', '2024-07-01T12:00', NY, ['2024-07-01T16:00:00Z']],
	['midnight', '2024-01-01T00:00', NY, ['2024-01-01T05:00:00Z']],
	['quarter-hour offset', '2024-01-01T00:00', 'Asia/Kathmandu', ['2023-12-31T18:15:00Z']],
	['DST gap', '2024-03-10T02:30', NY, []],
	['end of DST gap', '2024-03-10T03:00', NY, ['2024-03-10T07:00:00Z']],
	['DST fold', '2024-11-03T01:30', NY, ['2024-11-03T05:30:00Z', '2024-11-03T06:30:00Z']],
	['end of DST fold', '2024-11-03T02:00', NY, ['2024-11-03T07:00:00Z']],
	['half-hour fold', '2024-04-07T01:45', 'Australia/Lord_Howe', ['2024-04-06T14:45:00Z', '2024-04-06T15:15:00Z']],
	['skipped day', '2011-12-30T12:00', 'Pacific/Apia', []],
	['repeated day', '1867-10-19T00:00', 'America/Juneau', ['1867-10-18T08:57:41Z', '1867-10-19T08:57:41Z']],
	['local mean time', '1890-01-01T00:00', 'Europe/Paris', ['1889-12-31T23:50:39Z']],
	['20th-century second offset', '1960-01-01T00:00', 'Africa/Monrovia', ['1960-01-01T00:44:30Z']],
	['fold leaving local mean time', '1883-11-18T12:00', NY, ['1883-11-18T16:56:02Z', '1883-11-18T17:00:00Z']],
	['first supported minute', '1800-01-01T00:00', NY, ['1800-01-01T04:56:02Z']],
	['far-future DST', '2399-07-01T12:00', NY, ['2399-07-01T16:00:00Z']],
	['last supported minute', '2399-12-31T23:59', 'UTC', ['2399-12-31T23:59:00Z']]
];

for (const [name, local, zone, expected] of cases)
	test(name, () => assert.deepEqual(utcForLocal(local, zone), expected.map(Date.parse)));

test('rejects malformed or out-of-range local times', () => {
	for (const local of [
		undefined,
		null,
		0,
		'',
		['2024-01-01T00:00'],
		'2024-01-01',
		'2024-01-01 00:00',
		'2024-1-01T00:00',
		'2024-01-01T00:00:00',
		'2024-01-01T00:00Z',
		'2024-01-01T00:00\n',
		'2023-02-29T00:00',
		'2024-02-30T00:00',
		'2024-13-01T00:00',
		'2024-01-01T24:00',
		'2024-01-01T00:60',
		'1799-12-31T23:59',
		'2400-01-01T00:00'
	])
		assert.throws(() => utcForLocal(local, 'UTC'), RangeError, String(local));
});

test('rejects invalid zones', () => {
	for (const zone of [undefined, null, 0, '', 'Mars/Base', '+05:00', '-05:00', '\u221205:00'])
		assert.throws(() => utcForLocal('2024-01-01T00:00', zone), RangeError, String(zone));
});

test('reject ambiguous local abbreviations', () => {
	for (const z of ['PST', 'CST', 'IST', 'pst']) assert.throws(() => utcForLocal('2000-01-01T12:00', z), RangeError);
});
