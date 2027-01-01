// exchange79.mjs
const MAX_RECORDS = 250;
const MAX_BYTES = 256 * 1024;
const REQUIRED = ['date', 'time', 'zone', 'latitude', 'longitude'];
const COLUMNS = [...REQUIRED, 'utc'];
const UNIX_EPOCH_JD = 2440587.5;

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const ZONE = /^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+)*$/;
const DECIMAL = /^[+-]?\d{1,3}(?:\.\d{1,20})?$/;
const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

const isoSeconds = (ms) => `${new Date(ms).toISOString().slice(0, 19)}Z`;

function isRealDate(value) {
	const match = DATE.exec(value);
	if (!match) return false;
	const [year, month, day] = match.slice(1).map(Number);
	if (year < 1800 || year > 2399 || month < 1 || month > 12) return false;
	return day >= 1 && day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Every accepted value matches a strict whitelist, so no field can hold a formula.
// Messages never repeat the input.
function checkData(source) {
	const fail = (error) => ({ error, data: null });
	if (!source || typeof source !== 'object') return fail('Chart data is missing.');

	const { bd, bt, zone, lat, lng } = source;
	if ([bd, bt, zone, lat, lng].some((value) => typeof value !== 'string')) {
		return fail('Chart data must contain text values only.');
	}
	if (!isRealDate(bd)) {
		return fail('Date must be a real date written as YYYY-MM-DD, from 1800 to 2399.');
	}
	if (bt === '') {
		return fail('Birth time is unknown. Add a time as HH:mm to include this chart.');
	}
	if (!TIME.test(bt)) return fail('Time must use the 24-hour HH:mm format, such as 09:05.');
	if (zone.length > 64 || !ZONE.test(zone)) {
		return fail('Zone must be an IANA time zone, such as Europe/Rome.');
	}
	if ((lat === '') !== (lng === '')) {
		return fail('Latitude and longitude must both be filled in or both be blank.');
	}
	if (lat !== '') {
		if (!DECIMAL.test(lat) || Math.abs(Number(lat)) > 90) {
			return fail('Latitude must be a decimal number from -90 to 90.');
		}
		if (!DECIMAL.test(lng) || Math.abs(Number(lng)) > 180) {
			return fail('Longitude must be a decimal number from -180 to 180.');
		}
	}
	// A leading plus is a formula trigger in spreadsheets and carries no information.
	return {
		error: '',
		data: { bd, bt, zone, lat: lat.replace(/^\+/, ''), lng: lng.replace(/^\+/, '') }
	};
}

const isDelimiter = (char) => char === ',' || char === '\n' || char === '\r';

function endLine(text, index, line) {
	if (index >= text.length) return { next: index, nextLine: line };
	const width = text[index] === '\r' && text[index + 1] === '\n' ? 2 : 1;
	return { next: index + width, nextLine: line + 1 };
}

function skipLine(text, start, line) {
	let index = start;
	while (index < text.length && text[index] !== '\n' && text[index] !== '\r') index++;
	return endLine(text, index, line);
}

// Returns null when the quoting is malformed.
function scanRow(text, start, startLine) {
	const fields = [];
	let index = start;
	let line = startLine;

	for (;;) {
		let value = '';
		if (text[index] === '"') {
			index++;
			for (;;) {
				if (index >= text.length) return null;
				const char = text[index];
				if (char === '"') {
					if (text[index + 1] !== '"') {
						index++;
						break;
					}
					value += '"';
					index += 2;
					continue;
				}
				if (char === '\n' || (char === '\r' && text[index + 1] !== '\n')) line++;
				value += char;
				index++;
			}
			if (index < text.length && !isDelimiter(text[index])) return null;
		} else {
			const from = index;
			while (index < text.length && !isDelimiter(text[index])) {
				if (text[index] === '"') return null;
				index++;
			}
			value = text.slice(from, index);
		}

		fields.push(value.trim());
		if (text[index] !== ',') return { fields, ...endLine(text, index, line) };
		index++;
	}
}

function readHeader(fields) {
	const names = fields.map((field) => field.toLowerCase());
	if (REQUIRED.some((name) => !names.includes(name))) {
		throw new Error('The CSV header must include date, time, zone, latitude and longitude, separated by commas.');
	}
	if (COLUMNS.some((name) => names.indexOf(name) !== names.lastIndexOf(name))) {
		throw new Error('The CSV header contains a repeated column.');
	}
	return {
		width: names.length,
		at: Object.fromEntries(COLUMNS.map((name) => [name, names.indexOf(name)]))
	};
}

function readRecord(fields, header, utcForLocal) {
	const fail = (error) => ({ record: null, error });
	if (fields.length !== header.width) {
		return fail('This row does not have the same number of columns as the header.');
	}

	const cell = (name) => (header.at[name] < 0 ? '' : fields[header.at[name]]);
	const { data, error } = checkData({
		bd: cell('date'),
		bt: cell('time'),
		zone: cell('zone'),
		lat: cell('latitude'),
		lng: cell('longitude')
	});
	if (error) return fail(error);

	let moments;
	try {
		moments = utcForLocal(`${data.bd}T${data.bt}`, data.zone);
	} catch {
		return fail('The time zone is not recognized, or this local time is not valid there.');
	}
	if (!Array.isArray(moments) || !moments.every(Number.isFinite)) {
		return fail('This local time could not be converted to UTC.');
	}
	if (moments.length === 0) {
		return fail('This local time did not exist because the clocks moved forward.');
	}

	const utc = cell('utc');
	let moment = moments[0];
	if (utc !== '') {
		const supplied = UTC.test(utc) ? Date.parse(utc) : NaN;
		if (!Number.isFinite(supplied) || isoSeconds(supplied) !== utc) {
			return fail('UTC must be a real time written as YYYY-MM-DDTHH:mm:ssZ.');
		}
		moment = moments.find((value) => Math.round(value / 1000) * 1000 === supplied);
		if (moment === undefined) {
			return fail('UTC does not match the date, time and zone in this row.');
		}
	} else if (moments.length > 1) {
		return fail('This local time happened twice. Add the utc column to choose the right one.');
	}

	return { record: { birth: moment / 86400000 + UNIX_EPOCH_JD, data }, error: '' };
}

export function parse79(text, utcForLocal) {
	if (typeof text !== 'string') throw new Error('The CSV file could not be read as text.');
	if (text.length > MAX_BYTES || new TextEncoder().encode(text).length > MAX_BYTES) {
		throw new Error('The CSV file is larger than 256 KiB.');
	}

	const results = [];
	let header = null;
	let index = text.startsWith('\uFEFF') ? 1 : 0;
	let line = 1;

	while (index < text.length) {
		const rowLine = line;
		const row = scanRow(text, index, line);
		// After bad quoting, resume on the next physical line so later rows survive.
		({ next: index, nextLine: line } = row ?? skipLine(text, index, line));
		if (row?.fields.every((field) => field === '')) continue;

		if (!header) {
			if (!row) throw new Error('The CSV header has invalid quotation marks.');
			header = readHeader(row.fields);
			continue;
		}
		if (results.length >= MAX_RECORDS) {
			throw new Error('The CSV file contains more than 250 records.');
		}
		results.push({
			line: rowLine,
			...(row
				? readRecord(row.fields, header, utcForLocal)
				: { record: null, error: 'This row has invalid quotation marks.' })
		});
	}

	if (!header) throw new Error('The CSV file is empty.');
	return results;
}

export function csv79(records) {
	if (!Array.isArray(records)) throw new Error('There are no charts to export.');
	if (records.length > MAX_RECORDS) {
		throw new Error('No more than 250 records can be exported at once.');
	}

	const rows = records.map((record, index) => {
		const { data, error } = checkData(record?.data);
		if (error) throw new Error(`Record ${index + 1} cannot be exported. ${error}`);

		// Rounding to whole seconds removes Julian date floating-point noise.
		const ms = Number.isFinite(record.birth) ? Math.round((record.birth - UNIX_EPOCH_JD) * 86400) * 1000 : NaN;
		const local = Date.parse(`${data.bd}T${data.bt}:00Z`);
		if (!(Math.abs(ms - local) <= 86400000)) {
			throw new Error(
				`Record ${index + 1} cannot be exported. Its birth moment does not match its date and time.`
			);
		}
		return [data.bd, data.bt, data.zone, data.lat, data.lng, isoSeconds(ms)].join(',');
	});

	return `${[COLUMNS.join(','), ...rows].join('\r\n')}\r\n`;
}
