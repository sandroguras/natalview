// library18.test.mjs: run with node --test library18.test.mjs (not yet executed)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as lib from './library18.mjs';
const data = { bd: '1990-06-15', bt: '14:30', zone: 'Europe/London', lat: '51.5', lng: '-0.12' };
const chart = { letter: 'A', birth: 2448058.0625, data };
const validBirth = (birth, { bd }) => Math.abs(birth - Date.parse(`${bd}T00:00:00Z`) / 864e5 - 2440587.5) < 2;
const record = (id, name, favorite = false) => ({ id, name, favorite, birth: chart.birth, data });
const memory = (text = null) => ({
	text,
	writes: 0,
	getItem() {
		return this.text;
	},
	setItem(key, value) {
		assert.equal(key, 'nv-library18');
		this.text = value;
		this.writes += 1;
	}
});
const add = (name) => (records) => lib.addRecord18(records, { id: name, name, chart }, validBirth);
test('chart data is checked field by field', () => {
	assert.deepEqual(lib.cleanData18({ ...data, extra: 'x' }), data);
	assert.ok(lib.cleanData18({ ...data, lat: '', lng: '' }));
	for (const bad of [
		{ bd: '2023-02-30' },
		{ bt: '24:00' },
		{ zone: 'Mars/Phobos' },
		{ lat: '' },
		{ lat: '91' },
		{ lng: '1e2' },
		{ lat: 51 }
	])
		assert.equal(lib.cleanData18({ ...data, ...bad }), null);
});
test('birth must match the date and a throwing check rejects', () => {
	assert.ok(lib.cleanRecord18(record('1', 'Ada'), validBirth));
	assert.equal(lib.cleanRecord18({ ...record('1', 'Ada'), birth: 2440000 }, validBirth), null);
	assert.equal(
		lib.cleanRecord18(record('1', 'Ada'), () => {
			throw new Error('no');
		}),
		null
	);
});
test('adding round-trips, and a duplicate name replaces nothing', () => {
	const storage = memory();
	assert.equal(lib.updateLibrary18(storage, validBirth, add('Ada')).ok, true);
	assert.deepEqual(lib.readLibrary18(storage, validBirth).records, [record('Ada', 'Ada')]);
	assert.equal(lib.updateLibrary18(storage, validBirth, add(' ada ')).error, 'taken');
	assert.equal(storage.writes, 1);
});
test('corrupt storage is left alone until it is discarded', () => {
	for (const text of ['{oops', '{}', 'null']) {
		const storage = memory(text);
		assert.equal(lib.updateLibrary18(storage, validBirth, add('Ada')).error, 'corrupt');
		assert.equal(storage.text, text);
		assert.equal(lib.discardUnreadable18(storage, validBirth).ok, true);
		assert.equal(storage.text, '[]');
	}
});
test('unreadable entries survive other writes', () => {
	const storage = memory(JSON.stringify([{ odd: 1 }, record('1', 'Ada')]));
	assert.equal(lib.updateLibrary18(storage, validBirth, add('Bo')).ok, true);
	assert.deepEqual(JSON.parse(storage.text).at(-1), { odd: 1 });
	assert.equal(lib.readLibrary18(storage, validBirth).records.length, 2);
});
test('blocked and full storage return errors with the old state', () => {
	const fail = () => {
		throw new Error('QuotaExceededError');
	};
	assert.equal(lib.readLibrary18({ getItem: fail }, validBirth).error, 'blocked');
	const full = { getItem: () => JSON.stringify([record('1', 'Ada')]), setItem: fail };
	const result = lib.updateLibrary18(full, validBirth, add('Bo'));
	assert.equal(result.error, 'write');
	assert.equal(result.state.records.length, 1);
});
test('rename, favorite, delete and search', () => {
	const records = [record('1', 'Ada'), record('2', 'Bo')];
	assert.equal(lib.renameRecord18(records, '1', 'BO').error, 'taken');
	assert.equal(lib.renameRecord18(records, '1', 'x'.repeat(61)).error, 'name');
	assert.equal(lib.renameRecord18(records, '1', 'ADA').records[0].name, 'ADA');
	const starred = lib.favoriteRecord18(records, '2', true).records;
	assert.deepEqual(
		lib.searchRecords18(starred, '').map((item) => item.id),
		['2', '1']
	);
	assert.deepEqual(
		lib.searchRecords18(starred, 'ada london').map((item) => item.id),
		['1']
	);
	assert.deepEqual(lib.removeRecord18(records, '1').records, [records[1]]);
	assert.equal(lib.removeRecord18(records, '9').error, 'missing');
});
