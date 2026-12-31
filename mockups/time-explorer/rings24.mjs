// rings24.mjs
// Zodiac-ring bands for the offline wheel. Every angle is in degrees.
// Pass a stable `sun` function: annual boundaries are cached per callback identity.

const GATES = [
	41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53,
	62, 56, 31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50, 28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58,
	38, 54, 61, 60
];
const ANIMALS = ['Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig', 'Rat', 'Ox'];
const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];
const HEBREW_START = ['Tishri', 'Heshvan', 'Kislev', 'Tevet', 'Shevat'];
const HEBREW_END = ['Nisan', 'Iyar', 'Sivan', 'Tamuz', 'Av', 'Elul'];
const CACHE_LIMIT = 16;

const formatters = new Map();
const boundaryCaches = new WeakMap();

const mod = (n, size = 360) => ((n % size) + size) % size;
const digitalRoot = (n) => 1 + mod(n - 1, 9);
const named = (label) => ({ label, short: label.slice(0, 3) });

/** Small LRU lookup. Null results are returned but never stored. */
function remember(map, key, make) {
	let value = map.get(key);
	if (value === undefined) {
		value = make();
		if (value === null) return null;
		if (map.size >= CACHE_LIMIT) map.delete(map.keys().next().value);
	} else {
		map.delete(key);
	}
	map.set(key, value);
	return value;
}

/** Calendar fields in the zone; BC years use astronomical numbering. */
function fields(ms, zone, calendar) {
	const formatter = remember(
		formatters,
		`${calendar}|${zone}`,
		() =>
			new Intl.DateTimeFormat(`en-US-u-ca-${calendar}-nu-latn`, {
				timeZone: zone,
				era: 'short',
				year: 'numeric',
				month: 'numeric',
				day: 'numeric'
			})
	);
	const parts = {};
	for (const { type, value } of formatter.formatToParts(ms)) parts[type] = value;
	const year = Number(parts.year);
	return {
		year: calendar === 'gregory' && parts.era?.startsWith('B') ? 1 - year : year,
		month: Number(parts.month),
		day: Number(parts.day)
	};
}

/** First instant of the civil day that holds `ms`. Zone offsets are whole seconds, so the result is exact. */
function civilStart(ms, zone) {
	const civil = (seconds) => {
		const { year, month, day } = fields(seconds * 1000, zone, 'gregory');
		return year * 10_000 + month * 100 + day;
	};
	let after = Math.floor(ms / 1000);
	const target = civil(after);
	let before = after - 28 * 3600;
	while (after - before > 1) {
		const middle = Math.floor((before + after) / 2);
		if (civil(middle) >= target) after = middle;
		else before = middle;
	}
	return after * 1000;
}

/** Local midnights that begin every month of the selected calendar year, and the one that begins the next year. */
function monthStarts(ms, zone, calendar, year, month22) {
	const inYear = (month) => fields(month.days[0].ms, zone, calendar).year === year;
	let current = month22(ms, zone, calendar);
	for (let i = 0; i < 13; i++) {
		const previous = month22(current.prev, zone, calendar);
		if (!inYear(previous)) break;
		current = previous;
	}
	// month22 gives local noon for each day.
	const starts = [civilStart(current.days[0].ms, zone)];
	while (starts.length < 13) {
		const following = month22(current.next, zone, calendar);
		if (!inYear(following)) break;
		current = following;
		starts.push(civilStart(current.days[0].ms, zone));
	}
	return { starts, next: civilStart(current.next, zone) };
}

function annualBoundaries(calendar, year, { ms, zone, month22, sun }) {
	if (!boundaryCaches.has(sun)) boundaryCaches.set(sun, new Map());
	return remember(boundaryCaches.get(sun), `${calendar}|${zone}|${year}`, () => {
		const { starts, next } = monthStarts(ms, zone, calendar, year, month22);
		const complete = starts.length === 12 || (calendar === 'hebrew' && starts.length === 13);
		const open = starts.map((start) => sun(start));
		if (!complete || !open.every(Number.isFinite)) return null;
		return { open, closing: null, last: starts[starts.length - 1], next };
	});
}

/**
 * Boundaries for a moment in the year. In a long year (366 days or thirteen Hebrew months) the Sun is back in the
 * first month's degrees before the last month ends. During that month only, the first band begins where the following
 * year does, and the last band reaches up to it. Both versions stay cached with the year.
 */
function boundariesAt(annual, ms, sun) {
	if (ms < annual.last) return annual.open;
	if (!annual.closing) {
		const boundary = sun(annual.next);
		if (!Number.isFinite(boundary)) return null;
		const [first, second] = annual.open;
		// A short year ends before the Sun returns: the boundary then falls outside the first month.
		const long = mod(boundary - first) < mod(second - first);
		annual.closing = long ? [boundary, ...annual.open.slice(1)] : annual.open;
	}
	return annual.closing;
}

function equalBands(start, names) {
	const width = 360 / names.length;
	return names.map((name, i) => {
		const a = mod(start + i * width);
		return { a, b: a + width, ...name };
	});
}

/** Each band ends where the next begins; the last closes on the first. */
function solarBands(longitudes, shift, names) {
	return longitudes.map((longitude, i) => {
		const a = mod(longitude + shift);
		const next = longitudes[(i + 1) % longitudes.length];
		return { a, b: a + mod(next - longitude), ...names[i] };
	});
}

function hebrewNames(count) {
	const adar =
		count === 13
			? [
					{ label: 'Adar I', short: 'Ad1' },
					{ label: 'Adar II', short: 'Ad2' }
				]
			: [named('Adar')];
	return [...HEBREW_START.map(named), ...adar, ...HEBREW_END.map(named)];
}

export function bands24(key, options = {}) {
	const { ms, birth, zone, shift = 0, vedic = 0, mansions, month22, sun } = options;

	if (key === 'gates') {
		return equalBands(
			302 + shift,
			GATES.map((n) => ({ label: `Gate ${n}`, short: `${n}` }))
		);
	}
	if (key === 'chinese') return equalBands(315 + shift, ANIMALS.map(named));
	if (key === 'vedic') {
		if (mansions?.length !== 27) return [];
		// Numbers stay unique where names share a prefix (Purva, Uttara).
		return equalBands(
			vedic,
			mansions.map((label, i) => ({ label, short: `${i + 1}` }))
		);
	}

	if (key !== 'numerology' && key !== 'hebrew') return [];
	if (!Number.isFinite(ms) || typeof sun !== 'function' || typeof month22 !== 'function') return [];
	if (key === 'numerology' && !Number.isFinite(birth)) return [];

	const calendar = key === 'hebrew' ? 'hebrew' : 'gregory';
	const { year } = fields(ms, zone, calendar);
	const annual = annualBoundaries(calendar, year, { ms, zone, month22, sun });
	const longitudes = annual && boundariesAt(annual, ms, sun);
	if (!longitudes) return [];
	if (key === 'hebrew') return solarBands(longitudes, shift, hebrewNames(longitudes.length));

	const born = fields(birth, zone, 'gregory');
	const names = MONTHS.map((month, i) => {
		const number = digitalRoot(born.day + born.month + year + i + 1);
		return { label: `${month} · Personal month ${number}`, short: `${number}` };
	});
	return solarBands(longitudes, shift, names);
}
