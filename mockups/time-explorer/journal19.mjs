// journal19.mjs
export const JOURNAL_KEY = 'nv-journal19';
export const JOURNAL_TAGS = Object.freeze(['Observation', 'Transit', 'Life event', 'Question']);

const VERSION = 1;
const MIN_TIME = Date.UTC(1800, 0, 1);
const MAX_TIME = Date.UTC(2400, 0, 1) - 1;
const FIELDS = 'id,note,revision,tag,time,title';

// Messages are fixed text: never add user input or a cause, since native errors can quote stored data.
const MESSAGES = {
	'invalid-entry': 'The journal entry is not valid.',
	'invalid-time': 'Choose a date between the years 1800 and 2399.',
	'invalid-title': 'Enter a title of 1 to 90 characters.',
	'invalid-note': 'Keep the note within 4000 characters.',
	'invalid-tag': 'Choose one of the available tags.',
	corrupt: 'The saved journal cannot be read. Nothing was changed.',
	unavailable: 'Journal storage is not available.',
	quota: 'Storage is full. The change was not saved.',
	write: 'The change could not be saved.',
	missing: 'This journal entry no longer exists.',
	stale: 'This journal entry changed elsewhere. Reload it and try again.',
	duplicate: 'A unique entry ID could not be created. Try again.'
};

function fail(code) {
	throw Object.assign(new Error(MESSAGES[code]), { name: 'JournalError', code });
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const fold = (text) => String(text).normalize('NFC').toLowerCase();

function clean(entry) {
	if (!isObject(entry)) fail('invalid-entry');
	const { time, title, note = '', tag } = entry;
	if (!Number.isInteger(time) || time < MIN_TIME || time > MAX_TIME) fail('invalid-time');
	const cleanTitle = typeof title === 'string' ? title.trim() : '';
	if (!cleanTitle || cleanTitle.length > 90) fail('invalid-title');
	if (typeof note !== 'string' || note.trim().length > 4000) fail('invalid-note');
	if (!JOURNAL_TAGS.includes(tag)) fail('invalid-tag');
	return { time, title: cleanTitle, note: note.trim(), tag };
}

function isStoredRecord(record) {
	if (!isObject(record) || Object.keys(record).sort().join() !== FIELDS) return false;
	if (typeof record.id !== 'string' || !record.id) return false;
	if (!Number.isSafeInteger(record.revision) || record.revision < 1) return false;
	try {
		const { title, note } = clean(record);
		return title === record.title && note === record.note;
	} catch {
		return false;
	}
}

export function journal19(storage) {
	function read() {
		let raw;
		try {
			raw = storage.getItem(JOURNAL_KEY);
		} catch {
			fail('unavailable');
		}
		if (raw === null) return [];
		let data;
		try {
			data = JSON.parse(raw);
		} catch {
			fail('corrupt');
		}
		if (!isObject(data) || data.version !== VERSION || !Array.isArray(data.records)) fail('corrupt');
		const { records } = data;
		if (!records.every(isStoredRecord)) fail('corrupt');
		if (new Set(records.map(({ id }) => id)).size !== records.length) fail('corrupt');
		return records;
	}

	function write(records) {
		try {
			storage.setItem(JOURNAL_KEY, JSON.stringify({ version: VERSION, records }));
		} catch (error) {
			fail(['QuotaExceededError', 'NS_ERROR_DOM_QUOTA_REACHED'].includes(error?.name) ? 'quota' : 'write');
		}
	}

	function locate(records, id, expectedRevision) {
		const index = records.findIndex((record) => record.id === id);
		if (index < 0) fail('missing');
		if (records[index].revision !== expectedRevision) fail('stale');
		return index;
	}

	return {
		list(query = '', tag = '') {
			const needle = fold(query).trim();
			return read()
				.filter((record) => !tag || record.tag === tag)
				.filter(({ title, note }) => fold(title).includes(needle) || fold(note).includes(needle))
				.sort((a, b) => b.time - a.time);
		},

		save(entry, expectedRevision) {
			const fields = clean(entry);
			const records = read();
			if (entry.id === undefined) {
				const record = { id: crypto.randomUUID(), ...fields, revision: 1 };
				if (records.some(({ id }) => id === record.id)) fail('duplicate');
				write([...records, record]);
				return record;
			}
			const index = locate(records, entry.id, expectedRevision);
			const record = { id: entry.id, ...fields, revision: expectedRevision + 1 };
			write(records.with(index, record));
			return record;
		},

		remove(id, expectedRevision) {
			const records = read();
			write(records.toSpliced(locate(records, id, expectedRevision), 1));
		}
	};
}
