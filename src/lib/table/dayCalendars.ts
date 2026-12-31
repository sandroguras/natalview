export interface CalendarRow {
	/** Intl calendar identifier. */
	id: string;
	label: string;
	value: string;
}

const UNIX_EPOCH_JD = 2440587.5;
const DAY_MS = 86_400_000;

/** A day inside years 1 to 9999, so the local date keeps a four-digit year in every time zone. */
const FIRST_MS = Date.parse('0001-01-02T00:00:00Z');
const LAST_MS = Date.parse('9999-12-31T00:00:00Z');

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Unix time of UTC noon. Errors never repeat the input, which can be a birth date. */
function noonOf(iso: string): number {
	const ms = ISO_DATE.test(iso) && !iso.startsWith('0000') ? Date.parse(`${iso}T12:00:00Z`) : NaN;
	// Some engines roll 30 February forward, so the date must survive a round trip.
	if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== iso) {
		throw new RangeError('Expected a calendar date as YYYY-MM-DD');
	}
	return ms;
}

const civilFormats = new Map<string, Intl.DateTimeFormat>();

function civilFormat(zone: string): Intl.DateTimeFormat {
	let format = civilFormats.get(zone);
	if (!format) {
		// Throws RangeError for an unknown time zone.
		format = new Intl.DateTimeFormat('en', {
			calendar: 'gregory',
			numberingSystem: 'latn',
			timeZone: zone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		});
		civilFormats.set(zone, format);
	}
	return format;
}

/** The Gregorian date (YYYY-MM-DD) on the wall calendar of an IANA time zone at a Julian day. */
export function civilDate(moment: number, zone: string): string {
	// Whole milliseconds absorb the rounding of a Julian day, which could move midnight to the day before.
	const ms = Math.round((moment - UNIX_EPOCH_JD) * DAY_MS);
	if (!(ms >= FIRST_MS && ms < LAST_MS)) throw new RangeError('Moment is outside the supported years');

	const parts = civilFormat(zone).formatToParts(ms);
	const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '';
	return `${part('year').padStart(4, '0')}-${part('month')}-${part('day')}`;
}

/**
 * Calendars in display order, with English names for browsers that cannot translate them.
 * `gregory` and `iso8601` are left out: they repeat the date the visitor already sees.
 */
const CALENDARS = [
	['chinese', 'Chinese'],
	['hebrew', 'Hebrew'],
	['islamic-civil', 'Islamic (civil)'],
	['persian', 'Persian'],
	['dangi', 'Korean (Dangi)'],
	['islamic-tbla', 'Islamic (tabular)'],
	['islamic-umalqura', 'Islamic (Umm al-Qura)'],
	['indian', 'Indian national'],
	['buddhist', 'Buddhist'],
	['coptic', 'Coptic'],
	['ethiopic', 'Ethiopian'],
	['ethioaa', 'Ethiopian (Amete Alem)'],
	['japanese', 'Japanese'],
	['roc', 'Minguo (ROC)']
] as const;

/** These two count years in a cycle and have no era. */
const NO_ERA: ReadonlySet<string> = new Set(['chinese', 'dangi']);

interface CalendarFormat {
	id: string;
	label: string;
	format: Intl.DateTimeFormat;
}

const calendarFormats = new Map<string, CalendarFormat[]>();

function calendarNames(intl: string): (id: string) => string | undefined {
	try {
		const names = new Intl.DisplayNames(intl, { type: 'calendar', fallback: 'none' });
		return (id) => {
			try {
				return names.of(id);
			} catch {
				return undefined;
			}
		};
	} catch {
		return () => undefined;
	}
}

function formatsFor(intl: string): CalendarFormat[] {
	const cached = calendarFormats.get(intl);
	if (cached) return cached;

	const nameOf = calendarNames(intl);
	// An unsupported calendar silently becomes another one, usually Gregorian, so the filter drops it.
	const formats = CALENDARS.map(([id, name]) => ({
		id,
		label: nameOf(id) || name,
		format: new Intl.DateTimeFormat(intl, {
			calendar: id,
			numberingSystem: 'latn',
			timeZone: 'UTC',
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			...(NO_ERA.has(id) ? {} : { era: 'short' as const })
		})
	})).filter(({ id, format }) => format.resolvedOptions().calendar === id);
	calendarFormats.set(intl, formats);
	return formats;
}

/** The same civil day in other calendars: Chinese, Hebrew, Islamic civil and Persian first. */
export function calendarRows(iso: string, intl: string): CalendarRow[] {
	const noon = noonOf(iso);
	return formatsFor(intl).map(({ id, label, format }) => ({
		id,
		label,
		value: format
			.formatToParts(noon)
			// Some ICU versions have no name for the Coptic and Ethiopian eras and print "ERA1".
			.filter(({ type, value }) => !(type === 'era' && /^ERA\d$/.test(value)))
			.map(({ value }) => value)
			.join('')
			.replace(/\s+/g, ' ')
			.trim()
	}));
}

/** Julian day number of the Long Count's zero date in the GMT correlation. */
const MAYA_EPOCH = 584283;
/** Julian day number of 1 January 1970. */
const UNIX_EPOCH_DAY = 2440588;
const LONG_COUNT_UNITS = [144000, 7200, 360, 20, 1];
const TZOLKIN_DAYS = [
	'Ajaw',
	'Imix',
	'Ik’',
	'Ak’bal',
	'K’an',
	'Chikchan',
	'Kimi',
	'Manik’',
	'Lamat',
	'Muluk',
	'Ok',
	'Chuwen',
	'Eb',
	'Ben',
	'Ix',
	'Men',
	'K’ib',
	'Kaban',
	'Etz’nab',
	'Kawak'
];

/** Maya Long Count and Tzolkin day, for example "13.0.0.0.0 4 Ajaw" for 2012-12-21. */
export function maya(iso: string): string {
	const days = Math.floor(noonOf(iso) / DAY_MS) + UNIX_EPOCH_DAY - MAYA_EPOCH;
	let rest = days;
	const count = LONG_COUNT_UNITS.map((size) => {
		const digit = Math.floor(rest / size);
		rest -= digit * size;
		return digit;
	});
	// The zero date is 4 Ajaw.
	return `${count.join('.')} ${((days + 3) % 13) + 1} ${TZOLKIN_DAYS[days % 20]}`;
}

const digitSum = (digits: string) => [...digits].reduce((sum, digit) => sum + Number(digit), 0);

/**
 * Numerology's personal day: the digits of the birth month and day plus those of the full selected date.
 * Returns the sum and each reduction down to a single digit, so [68, 14, 5], or [6] when nothing needs reducing.
 */
export function personalDay(birth: string, iso: string): number[] {
	noonOf(birth);
	noonOf(iso);
	let sum = digitSum((birth.slice(5) + iso).replaceAll('-', ''));
	const steps = [sum];
	while (sum > 9) {
		sum = digitSum(String(sum));
		steps.push(sum);
	}
	return steps;
}
