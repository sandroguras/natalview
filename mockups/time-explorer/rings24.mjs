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

/** First-day instants of every month in the selected calendar year. */
function monthStarts(ms, zone, calendar, year, month22) {
	const inYear = (month) => fields(month.days[0].ms, zone, calendar).year === year;
	let current = month22(ms, zone, calendar);
	for (let i = 0; i < 13; i++) {
		const previous = month22(current.prev, zone, calendar);
		if (!inYear(previous)) break;
		current = previous;
	}
	const starts = [current.days[0].ms];
	while (starts.length < 13) {
		current = month22(current.next, zone, calendar);
		if (!inYear(current)) break;
		starts.push(current.days[0].ms);
	}
	return starts;
}

function annualBoundaries(calendar, year, { ms, zone, month22, sun }) {
	if (!boundaryCaches.has(sun)) boundaryCaches.set(sun, new Map());
	return remember(boundaryCaches.get(sun), `${calendar}|${zone}|${year}`, () => {
		const starts = monthStarts(ms, zone, calendar, year, month22);
		const complete = starts.length === 12 || (calendar === 'hebrew' && starts.length === 13);
		const longitudes = starts.map((start) => sun(start));
		return complete && longitudes.every(Number.isFinite) ? longitudes : null;
	});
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
	const longitudes = annualBoundaries(calendar, year, { ms, zone, month22, sun });
	if (!longitudes) return [];
	if (key === 'hebrew') return solarBands(longitudes, shift, hebrewNames(longitudes.length));

	const born = fields(birth, zone, 'gregory');
	const names = MONTHS.map((month, i) => {
		const number = digitalRoot(born.day + born.month + year + i + 1);
		return { label: `${month} · Personal month ${number}`, short: `${number}` };
	});
	return solarBands(longitudes, shift, names);
}
