// exchange79.test.mjs
// Written without access to zone.mjs and not yet run. Run: node --test exchange79.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { csv79, parse79 } from './exchange79.mjs';
import { utcForLocal } from './zone.mjs';

const HEADER = 'date,time,zone,latitude,longitude,utc';
const ROW = '2000-01-01,13:00,Europe/Rome,41.9,-12.5,';
const DATA = { bd: '2000-01-01', bt: '13:00', zone: 'Europe/Rome', lat: '41.9', lng: '-12.5' };
const RECORD = { birth: 2451545, data: DATA };

const parse = (...lines) => parse79(lines.join('\n'), utcForLocal);
const one = (row) => parse(HEADER, row)[0];
const rejects = (row, pattern = /\S/) => {
	const result = one(row);
	assert.equal(result.record, null);
	assert.match(result.error, pattern);
};

test('parses a valid row', () => {
	assert.deepEqual(parse(HEADER, ROW), [{ line: 2, record: RECORD, error: '' }]);
});

test('handles a BOM, CRLF, blank lines and correct source lines', () => {
	const results = parse79(`\uFEFF\r\n${HEADER}\r\n\r\n${ROW}\r\n,,,,,\r\n${ROW}\r\n`, utcForLocal);
	assert.deepEqual(
		results.map(({ line, error }) => [line, error]),
		[
			[4, ''],
			[6, '']
		]
	);
});

test('accepts reordered headers without utc and drops names', () => {
	const [first, second] = parse(
		'Name,Longitude,Latitude,Zone,Time,Date',
		'"Example ""A"", Person\nsecond line",-12.5,41.9,Europe/Rome,13:00,2000-01-01',
		'Example B,-12.5,41.9,Europe/Rome,13:00,2000-01-01'
	);
	assert.deepEqual(first, { line: 2, record: RECORD, error: '' });
	assert.deepEqual(second, { line: 4, record: RECORD, error: '' });
});

test('keeps good rows around corrupt ones', () => {
	const results = parse(
		HEADER,
		ROW,
		'"2000-01-01,13:00,Europe/Rome,,,',
		ROW,
		'2000-01-01,13:00',
		'2000-01-01,1"3:00,Europe/Rome,,,',
		ROW
	);
	assert.deepEqual(
		results.map(({ line, record }) => [line, record !== null]),
		[
			[2, true],
			[3, false],
			[4, true],
			[5, false],
			[6, false],
			[7, true]
		]
	);
	assert.ok(results.every(({ record, error }) => (record === null) === (error !== '')));
});

test('checks calendar dates and the year range', () => {
	for (const date of ['1799-12-31', '2400-01-01', '2023-02-29', '2000-13-01', '01/02/2000', '']) {
		rejects(`${date},13:00,Europe/Rome,,,`, /Date/);
	}
	assert.equal(one('2024-02-29,13:00,Europe/Rome,,,').error, '');
});

test('flags a missing time as unknown and rejects malformed times', () => {
	rejects('2000-01-01,,Europe/Rome,,,', /unknown/);
	for (const time of ['24:00', '9:05', '12:60', '12:00:00']) {
		rejects(`2000-01-01,${time},Europe/Rome,,,`, /Time/);
	}
});

test('rejects invalid zones', () => {
	for (const zone of ['', '+02:00', '=Europe/Rome', 'Europe/Not_A_City']) {
		rejects(`2000-01-01,13:00,${zone},,,`);
	}
});

test('checks coordinates', () => {
	assert.equal(one('2000-01-01,13:00,Europe/Rome,,,').error, '');
	assert.equal(one('2000-01-01,13:00,Europe/Rome,-90,180,').error, '');
	assert.equal(one('2000-01-01,13:00,Europe/Rome,+41.9,-12.5,').record.data.lat, '41.9');
	for (const pair of ['41.9,', ',12.5', '90.1,0', '0,180.1', '1e1,0', '0x10,0', 'NaN,0']) {
		rejects(`2000-01-01,13:00,Europe/Rome,${pair},`, /[Ll]atitude|[Ll]ongitude/);
	}
});

test('requires a supplied UTC to be valid and matching', () => {
	assert.equal(one(`${ROW}2000-01-01T12:00:00Z`).error, '');
	rejects(`${ROW}2000-01-01T13:00:00Z`, /does not match/);
	for (const utc of ['2000-01-01 12:00', '2000-02-30T12:00:00Z', '2000-01-01T12:00:00+00:00']) {
		rejects(`${ROW}${utc}`, /UTC must/);
	}
});

test('requires UTC for a repeated hour and round trips both moments', () => {
	const local = '2024-10-27,02:30,Europe/Rome,,,';
	rejects(local, /twice/);

	const results = parse(HEADER, `${local}2024-10-27T00:30:00Z`, `${local}2024-10-27T01:30:00Z`);
	assert.deepEqual(
		results.map(({ error }) => error),
		['', '']
	);
	const records = results.map(({ record }) => record);
	assert.ok(Math.abs((records[1].birth - records[0].birth) * 24 - 1) < 1e-6);
	assert.deepEqual(
		parse79(csv79(records), utcForLocal).map(({ record }) => record),
		records
	);
});

test('rejects a local time skipped by the clocks', () => {
	rejects('2024-03-31,02:30,Europe/Rome,,,');
	const [result] = parse79(`${HEADER}\n${ROW}`, () => []);
	assert.equal(result.record, null);
	assert.match(result.error, /did not exist/);
});

test('does not expose converter errors', () => {
	const [result] = parse79(`${HEADER}\n${ROW}`, () => {
		throw new Error('internal detail');
	});
	assert.equal(result.record, null);
	assert.doesNotMatch(result.error, /internal detail/);
});

test('throws for fatal header problems', () => {
	assert.throws(() => parse79('', utcForLocal), /empty/);
	assert.throws(() => parse79(null, utcForLocal), /read as text/);
	assert.throws(() => parse('date,time,zone', '2000-01-01,13:00,UTC'), /header must include/);
	assert.throws(() => parse(HEADER.replaceAll(',', ';'), ROW), /header must include/);
	assert.throws(() => parse(`${HEADER},date`, `${ROW},`), /repeated/);
	assert.throws(() => parse('"date,time', ROW), /quotation/);
});

test('enforces record and UTF-8 byte limits', () => {
	const rows = Array(250).fill(ROW);
	assert.equal(parse(HEADER, ...rows).length, 250);
	assert.throws(() => parse(HEADER, ...rows, ROW), /250/);
	assert.throws(() => parse79('é'.repeat(128 * 1024 + 1), utcForLocal), /256 KiB/);
	assert.equal(parse79(csv79(Array(250).fill(RECORD)), utcForLocal).length, 250);
	assert.throws(() => csv79(Array(251).fill(RECORD)), /250/);
});

test('exports the exact format without names', () => {
	const named = { ...RECORD, name: 'Example Person', data: { ...DATA, name: 'Example Person' } };
	assert.equal(csv79([named]), `${HEADER}\r\n2000-01-01,13:00,Europe/Rome,41.9,-12.5,2000-01-01T12:00:00Z\r\n`);
	assert.equal(csv79([]), `${HEADER}\r\n`);
});

test('keeps the seconds of historical local mean time', () => {
	const local = () => [Date.UTC(1850, 0, 1, 12) - 2996000];
	const [{ record }] = parse79(`${HEADER}\n1850-01-01,12:00,Europe/Rome,,,`, local);
	const csv = csv79([record]);
	assert.match(csv, /1850-01-01T11:10:04Z/);
	assert.deepEqual(parse79(csv, local)[0].record, record);
});

test('blocks formulas on import without repeating them', () => {
	for (const formula of ['=1+1', '+1+1', '-1+1', '@SUM(A1)', '\t=1+1']) {
		for (let column = 0; column < 6; column++) {
			const fields = ROW.split(',');
			fields[column] = `"${formula}"`;
			const result = one(fields.join(','));
			assert.equal(result.record, null);
			assert.ok(result.error);
			assert.ok(!result.error.includes(formula.trim()));
		}
	}
});

test('blocks formulas and inconsistent records on export', () => {
	for (const key of Object.keys(DATA)) {
		for (const value of ['=1+1', '+1+1', '-1+1', '@SUM(A1)', '\t=1', '1\r\n=1', 7, null]) {
			assert.throws(() => csv79([{ ...RECORD, data: { ...DATA, [key]: value } }]), /Record 1 cannot be exported/);
		}
	}
	for (const birth of [NaN, Infinity, '=1+1', 0]) {
		assert.throws(() => csv79([{ ...RECORD, birth }]), /birth moment/);
	}
	assert.throws(() => csv79([null]), /Record 1 cannot be exported/);
	assert.match(csv79([{ ...RECORD, data: { ...DATA, lat: '+41.9' } }]), /,41\.9,-12\.5,/);
});
