// calendars22.mjs
// Offline calendar data from Intl. Invalid input throws RangeError.
const DAY = 86_400_000;
const MAX_MONTH = 40; // Longest supported month is 32 days.
const MAX_GAP = 4; // Civil days a zone may skip in a row.
const MAX_CACHE = 256;
const MIN_MS = Date.UTC(101, 0, 1);
const MAX_MS = Date.UTC(9998, 0, 1);

const CANDIDATES = [
	['gregory', 'Gregorian'],
	['chinese', 'Chinese'],
	['dangi', 'Korean (Dangi)'],
	['hebrew', 'Hebrew'],
	['islamic-civil', 'Islamic (civil)'],
	['islamic-tbla', 'Islamic (tabular)'],
	['islamic-umalqura', 'Islamic (Umm al-Qura)'],
	['persian', 'Persian'],
	['indian', 'Indian national'],
	['buddhist', 'Buddhist'],
	['coptic', 'Coptic'],
	['ethiopic', 'Ethiopian'],
	['ethioaa', 'Ethiopian (Amete Alem)'],
	['japanese', 'Japanese'],
	['roc', 'Minguo (ROC)']
];

function isSupported(id) {
	try {
		return new Intl.DateTimeFormat(`en-u-ca-${id}`).resolvedOptions().calendar === id;
	} catch {
		return false;
	}
}

export const calendars22 = Object.freeze(
	CANDIDATES.filter(([id]) => isSupported(id)).map(([id, name]) => Object.freeze({ id, name }))
);

const OPTIONS = {
	wall: {
		year: 'numeric',
		month: 'numeric',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric',
		hourCycle: 'h23'
	},
	cell: { month: 'long', day: 'numeric' },
	date: { year: 'numeric', month: 'long', day: 'numeric' },
	title: { year: 'numeric', month: 'long' }
};
const NO_ERA = new Set(['gregory', 'chinese', 'dangi']);
// Some ICU versions expose raw placeholders for these eras.
const ERA_NAMES = {
	coptic: { ERA0: 'before AM', ERA1: 'AM' },
	ethiopic: { ERA0: 'AA', ERA1: 'AM' },
	ethioaa: { ERA0: 'AA' }
};
const cache = new Map();

function formatter(zone, id, kind) {
	const key = `${zone}|${id}|${kind}`;
	let result = cache.get(key);
	if (!result) {
		const options = { ...OPTIONS[kind], timeZone: zone };
		if ((kind === 'date' || kind === 'title') && !NO_ERA.has(id)) options.era = 'short';
		result = new Intl.DateTimeFormat(`en-u-ca-${id}-nu-latn`, options);
		if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
		cache.set(key, result);
	}
	return result;
}

function validate(ms, zone) {
	if (typeof ms !== 'number' || !(ms >= MIN_MS && ms < MAX_MS)) {
		throw new RangeError('ms must be Unix milliseconds within years 101 to 9997');
	}
	if (typeof zone !== 'string' || !zone) throw new RangeError('zone must be an IANA time zone');
	formatter(zone, 'gregory', 'wall'); // Throws RangeError for an unknown zone.
}

/** Local wall-clock time encoded as if it were UTC. */
function wall(ms, zone) {
	const p = {};
	for (const { type, value } of formatter(zone, 'gregory', 'wall').formatToParts(ms)) {
		p[type] = Number(value);
	}
	return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** Instant of local noon on a civil day number, or null if the zone skipped that day. */
function noon(civil, zone) {
	const target = civil * DAY + DAY / 2;
	let fallback = null;
	for (const probe of [target, target - DAY, target + DAY]) {
		const ms = target - (wall(probe, zone) - probe);
		const local = wall(ms, zone);
		if (local === target) return ms;
		if (fallback === null && Math.floor(local / DAY) === civil) fallback = ms;
	}
	return fallback;
}

function label(ms, zone, id, kind) {
	return formatter(zone, id, kind)
		.formatToParts(ms)
		.map(({ type, value }) => {
			if (type === 'era') return ERA_NAMES[id]?.[value] ?? value;
			if (type === 'month') return value.replace(/bis$/, ' (leap)');
			return value;
		})
		.join('')
		.trim();
}

export function dates22(ms, zone) {
	validate(ms, zone);
	return calendars22.map(({ id, name }) => ({ id, name, text: label(ms, zone, id, 'date') }));
}

function readCell(civil, zone, id) {
	const ms = noon(civil, zone);
	if (ms === null) return null;
	const cell = { civil, ms, month: '', day: 0 };
	for (const { type, value } of formatter(zone, id, 'cell').formatToParts(ms)) {
		if (type === 'month') cell.month = value;
		if (type === 'day') cell.day = Number.parseInt(value, 10);
	}
	return cell;
}

function step(cell, direction, zone, id) {
	for (let i = 1; i <= MAX_GAP; i++) {
		const found = readCell(cell.civil + direction * i, zone, id);
		if (found) return found;
	}
	throw new RangeError('No adjacent civil day found');
}

// Year and era are ignored: a Japanese era can change in the middle of a month.
// A falling day number also marks a new month if a leap month shares its name.
const sameMonth = (earlier, later) => earlier.month === later.month && earlier.day < later.day;

function monthStart(cell, zone, id) {
	let first = cell;
	for (let i = 0; i < MAX_MONTH; i++) {
		const before = step(first, -1, zone, id);
		if (!sameMonth(before, first)) return { first, before };
		first = before;
	}
	throw new RangeError('Month start not found');
}

export function month22(ms, zone, id) {
	validate(ms, zone);
	if (!calendars22.some((calendar) => calendar.id === id)) {
		throw new RangeError('Unsupported calendar');
	}
	const active = readCell(Math.floor(wall(ms, zone) / DAY), zone, id);
	if (!active) throw new RangeError('Civil day not found');
	const { first, before } = monthStart(active, zone, id);
	const cells = [first];
	let following = null;
	for (let i = 0; i < MAX_MONTH && !following; i++) {
		const last = cells[cells.length - 1];
		const cell = step(last, 1, zone, id);
		if (sameMonth(last, cell)) cells.push(cell);
		else following = cell;
	}
	if (!following) throw new RangeError('Month end not found');
	return {
		title: label(ms, zone, id, 'title'),
		days: cells.map((cell) => {
			const date = new Date(cell.civil * DAY);
			return {
				ms: cell.ms,
				day: cell.day,
				weekday: date.getUTCDay(),
				iso: date.toISOString().slice(0, 10)
			};
		}),
		prev: monthStart(before, zone, id).first.ms,
		next: following.ms
	};
}
