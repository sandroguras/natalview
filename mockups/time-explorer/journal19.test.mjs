// journal19.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { JOURNAL_KEY, journal19 } from './journal19.mjs';

const sample = (extra = {}) => ({
	time: Date.UTC(2020, 0, 1),
	title: 'Sample title',
	note: 'Sample note',
	tag: 'Observation',
	...extra
});
const code = (expected) => (error) => error.name === 'JournalError' && error.code === expected;

function setup(raw = null) {
	const state = { raw, writes: 0, error: null };
	const storage = {
		getItem: (key) => (key === JOURNAL_KEY ? state.raw : null),
		setItem(key, value) {
			assert.equal(key, JOURNAL_KEY);
			if (state.error) throw state.error;
			state.raw = value;
			state.writes += 1;
		}
	};
	return { state, storage, journal: journal19(storage) };
}

test('creates trimmed records, persists them and writes only on save', () => {
	const { state, storage, journal } = setup();
	assert.deepEqual(journal.list(), []);
	assert.equal(state.writes, 0);
	const saved = journal.save(sample({ title: '  Test  ', note: undefined }));
	assert.match(saved.id, /^[\da-f-]{36}$/);
	assert.deepEqual(saved, { ...sample({ title: 'Test', note: '' }), id: saved.id, revision: 1 });
	assert.deepEqual(journal19(storage).list(), [saved]);
	assert.equal(state.writes, 1);
});

test('sorts by newest event and filters by text and exact tag', () => {
	const { journal } = setup();
	journal.save(sample({ time: 1, title: 'Alpha', note: 'Hidden COMET' }));
	journal.save(sample({ time: 3, title: 'Comet', tag: 'Transit' }));
	journal.save(sample({ time: 2, title: 'Beta', tag: 'Question' }));
	const titles = (...args) => journal.list(...args).map(({ title }) => title);
	assert.deepEqual(titles(), ['Comet', 'Beta', 'Alpha']);
	assert.deepEqual(titles(' cOmEt '), ['Comet', 'Alpha']);
	assert.deepEqual(titles('comet', 'Transit'), ['Comet']);
	assert.deepEqual(titles('', 'transit'), []);
});

test('accepts limits and rejects invalid fields without writing', () => {
	const { state, journal } = setup();
	const min = Date.UTC(1800, 0, 1);
	const max = Date.UTC(2400, 0, 1) - 1;
	for (const time of [min, max]) journal.save(sample({ time, title: 'x'.repeat(90), note: 'x'.repeat(4000) }));
	const before = state.raw;
	const cases = [
		...[min - 1, max + 1, 1.5, NaN, '0'].map((time) => ['invalid-time', { time }]),
		...['', '   ', 'x'.repeat(91), 7].map((title) => ['invalid-title', { title }]),
		...['x'.repeat(4001), null].map((note) => ['invalid-note', { note }]),
		...['', 'transit', undefined].map((tag) => ['invalid-tag', { tag }])
	];
	for (const [expected, extra] of cases) assert.throws(() => journal.save(sample(extra)), code(expected));
	assert.throws(() => journal.save(null), code('invalid-entry'));
	assert.equal(state.raw, before);
});

test('edits and removes only with the current revision', () => {
	const { state, journal } = setup();
	const first = journal.save(sample());
	const edited = journal.save({ ...first, title: 'Edited' }, 1);
	assert.deepEqual(edited, { ...first, title: 'Edited', revision: 2 });
	const before = state.raw;
	for (const revision of [1, undefined]) {
		assert.throws(() => journal.save(first, revision), code('stale'));
		assert.throws(() => journal.remove(first.id, revision), code('stale'));
	}
	assert.throws(() => journal.save(sample({ id: 'unknown' }), 1), code('missing'));
	assert.throws(() => journal.remove('unknown', 1), code('missing'));
	assert.equal(state.raw, before);
	journal.remove(first.id, 2);
	assert.deepEqual(journal.list(), []);
});

test('never overwrites corrupt or invalid storage or exposes its contents', () => {
	const record = { ...sample({ title: 'SECRET' }), id: 'one', revision: 1 };
	const wrap = (...records) => JSON.stringify({ version: 1, records });
	const broken = [
		'',
		'SECRET',
		'null',
		'[]',
		JSON.stringify({ version: 2, records: [] }),
		wrap(null),
		wrap(record, record),
		wrap({ ...record, revision: 0 }),
		wrap({ ...record, title: ' SECRET ' }),
		wrap({ ...record, extra: 'SECRET' })
	];
	for (const raw of broken) {
		const { state, journal } = setup(raw);
		for (const action of [() => journal.list(), () => journal.save(sample()), () => journal.remove('one', 1)]) {
			assert.throws(action, (error) => {
				assert.ok(!error.message.includes('SECRET'));
				assert.equal(error.cause, undefined);
				return code('corrupt')(error);
			});
		}
		assert.equal(state.raw, raw);
		assert.equal(state.writes, 0);
	}
});

test('keeps existing data when an ID repeats or storage fails', (t) => {
	const { state, storage, journal } = setup();
	const { id } = journal.save(sample());
	const before = state.raw;
	const uuid = t.mock.method(crypto, 'randomUUID', () => id);
	assert.throws(() => journal.save(sample()), code('duplicate'));
	uuid.mock.restore();
	for (const [name, expected] of [
		['QuotaExceededError', 'quota'],
		['SecurityError', 'write']
	]) {
		state.error = Object.assign(new Error('SECRET'), { name });
		const safe = (error) => code(expected)(error) && !error.message.includes('SECRET');
		assert.throws(() => journal.save(sample()), safe);
		assert.throws(() => journal.remove(id, 1), safe);
	}
	assert.equal(state.raw, before);
	storage.getItem = () => {
		throw new Error('SECRET');
	};
	assert.throws(() => journal.list(), code('unavailable'));
});
