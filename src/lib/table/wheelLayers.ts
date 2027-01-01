// Optional rings around the timing wheel. Calculated on the device: nothing here is sent or logged.
import { bodyPosition } from '$lib/astro/ephemeris';
import { norm360 } from '$lib/astro/format';
import type { Chart, Zodiac } from '$lib/astro/types';
import { i18n } from '$lib/i18n/locale.svelte';
import { civilDate } from './dayCalendars';

export const LAYERS = ['gates', 'numerology', 'chinese', 'hebrew', 'vedic', 'tarot'] as const;
export type Layer = (typeof LAYERS)[number];

export interface Sector {
	/** Longitude where the sector begins, from 0 up to 360, in the natal chart's zodiac. */
	start: number;
	/** Width in degrees. The last sector of a ring can run past 360. */
	span: number;
	/** Full name in the page's language. */
	label: string;
	/** The same name, short enough for the dial. */
	short: string;
}

type Name = Pick<Sector, 'label' | 'short'>;
type MonthCalendar = 'gregory' | 'hebrew';

/** The 64 gates in zodiac order. Gate 41 opens the wheel at 2° Aquarius, tropical. */
const GATES = [
	41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53,
	62, 56, 31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50, 28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58,
	38, 54, 61, 60
];
const GATES_START = 302;
/** The Tiger's solar month begins at Lichun, when the Sun reaches 15° Aquarius, tropical. */
const TIGER_START = 315;

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const UNIX_EPOCH_JD = 2440587.5;
const CACHE_LIMIT = 16;

const toJd = (ms: number) => ms / DAY_MS + UNIX_EPOCH_JD;
const isoOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The shortest beginning of each name that no other name shares: three letters or more, one or more in Han and kana. */
function shortNames(names: readonly string[], letters = 3): string[] {
	const all = names.map((name) => name.normalize('NFC'));
	return all.map((name, i) => {
		const chars = Array.from(name);
		let size = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(name) ? 1 : letters;
		const shared = () => all.some((other, j) => j !== i && other.startsWith(chars.slice(0, size).join('')));
		while (size < chars.length && shared()) size++;
		return chars.slice(0, size).join('').trim();
	});
}

const byStart = (a: Sector, b: Sector) => a.start - b.start;

function equalSectors(origin: number, names: Name[]): Sector[] {
	const span = 360 / names.length;
	return names.map((name, i) => ({ start: norm360(origin + i * span), span, ...name })).sort(byStart);
}

/** How far the tropical zodiac runs ahead of the Lahiri one at a moment. */
function ayanamsa(moment: number): number {
	return norm360(bodyPosition(moment, 'sun', 'tropical').lon - bodyPosition(moment, 'sun', 'sidereal-lahiri').lon);
}

interface YearDays {
	/** UTC noon of the first civil day of every month. */
	days: number[];
	/** UTC noon of the first civil day of the following year. */
	next: number;
}

/** The months of the calendar year that holds the given day, and where the following year begins. */
function monthDays(calendar: MonthCalendar, iso: string): YearDays {
	if (calendar === 'gregory') {
		const year = Number(iso.slice(0, 4));
		return {
			days: Array.from({ length: 12 }, (_, month) => Date.UTC(year, month, 1, 12)),
			next: Date.UTC(year + 1, 0, 1, 12)
		};
	}
	const format = new Intl.DateTimeFormat('en', {
		calendar,
		numberingSystem: 'latn',
		timeZone: 'UTC',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric'
	});
	// An unsupported calendar silently becomes another one.
	if (format.resolvedOptions().calendar !== calendar) throw new RangeError('Calendar is not supported');
	const read = (ms: number) => {
		const parts = format.formatToParts(ms);
		const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
		return { year: part('year'), day: part('day') };
	};
	const firstOfMonth = (ms: number) => ms - (read(ms).day - 1) * DAY_MS;

	const today = Date.parse(`${iso}T12:00:00Z`);
	const { year } = read(today);
	let first = firstOfMonth(today);
	while (read(first - DAY_MS).year === year) first = firstOfMonth(first - DAY_MS);
	const days: number[] = [];
	// Months have 29 or 30 days, so 30 days on is always inside the next one.
	let next = first;
	for (; read(next).year === year; next = firstOfMonth(next + 30 * DAY_MS)) days.push(next);
	// A leap year has a thirteenth month, Adar I.
	if (days.length !== 12 && days.length !== 13) throw new RangeError('Incomplete calendar year');
	return { days, next };
}

/** The first moment of a civil day in a zone, to the second. A day the zone skipped begins with the next one. */
function civilStart(noon: number, zone: string): number {
	const iso = isoOf(noon);
	// No zone has ever been 16 hours or more from UTC.
	let before = noon - 28 * HOUR_MS;
	let after = noon + 4 * HOUR_MS;
	while (after - before > 1000) {
		const middle = Math.floor((before + after) / 2);
		if (civilDate(toJd(middle), zone) >= iso) after = middle;
		else before = middle;
	}
	return toJd(after);
}

/** Year rings, least recently used first. Playback asks for the same ring on every frame. */
const years = new Map<string, Sector[]>();

/**
 * The months of the calendar year around a moment, in calendar order. Each begins where the Sun stands at local midnight
 * on its first day. A Hebrew day really begins at sunset the evening before; like Intl, this counts civil days.
 *
 * A calendar year is not exactly one turn of the Sun, so the last month closes the circle on the first. In a long year
 * (366 days, or thirteen Hebrew months) the Sun is back in the first month's degrees before the last month ends. During
 * that last month the first sector therefore begins where the following year does, and the last one reaches up to it.
 * The first sector keeps this year's name. In every other month it begins where this year began.
 */
function monthSectors(calendar: MonthCalendar, zodiac: Zodiac, moment: number, zone: string, locale: string): Sector[] {
	const today = civilDate(moment, zone);
	const { days, next } = monthDays(calendar, today);
	const closing = today >= isoOf(days[days.length - 1]);
	// The closing month of a long year has its own boundaries, so it is cached apart from the rest of the year.
	const key = [calendar, days[0], closing ? 'closing' : 'open', zodiac, zone, locale].join('|');
	let sectors = years.get(key);
	if (!sectors) {
		const format = new Intl.DateTimeFormat(locale, {
			calendar,
			timeZone: 'UTC',
			month: 'long',
			...(calendar === 'gregory' ? { year: 'numeric' as const } : {})
		});
		const labels = days.map((day) => format.format(day));
		const shorts = shortNames(labels);
		if (days.length === 13) {
			// Adar I and Adar II differ only at the end.
			for (const [i, month] of [5, 6].entries()) {
				shorts[month] = `${Array.from(labels[month]).slice(0, 2).join('')}${i + 1}`;
			}
		}
		const sunAt = (day: number) => bodyPosition(civilStart(day, zone), 'sun', zodiac).lon;
		const starts = days.map(sunAt);
		if (closing) {
			const boundary = sunAt(next);
			// A short year ends before the Sun is back at its start: the boundary then falls outside the first month.
			if (norm360(boundary - starts[0]) < norm360(starts[1] - starts[0])) starts[0] = boundary;
		}
		sectors = starts.map((start, i) => ({
			start,
			span: norm360(starts[(i + 1) % starts.length] - start),
			label: labels[i],
			short: shorts[i]
		}));
		const oldest = years.keys().next();
		if (years.size >= CACHE_LIMIT && !oldest.done) years.delete(oldest.value);
	}
	years.delete(key);
	years.set(key, sectors);
	return sectors;
}

/** Personal months: the digital root of birth day + birth month + calendar year + calendar month. */
function numerologySectors(natal: Chart, moment: number, zone: string, locale: string, birthDate?: string): Sector[] {
	const [, birthMonth, birthDay] = (birthDate ?? civilDate(natal.input.jdUT, zone)).split('-').map(Number);
	const year = Number(civilDate(moment, zone).slice(0, 4));
	const number = new Intl.NumberFormat(locale, { useGrouping: false });
	return monthSectors('gregory', natal.input.settings.zodiac, moment, zone, locale)
		.map((sector, i) => {
			const personal = number.format(1 + ((birthDay + birthMonth + year + i) % 9));
			return { ...sector, label: `${sector.label} · ${personal}`, short: personal };
		})
		.sort(byStart);
}

/** The 36 decans with their Book T cards: 2 to 4 in cardinal signs, 5 to 7 in fixed ones, 8 to 10 in mutable ones. */
function tarotSectors(suits: readonly string[], locale: string): Sector[] {
	if (suits.length !== 4) return [];
	const shorts = shortNames(suits, 1);
	const number = new Intl.NumberFormat(locale);
	const cards = Array.from({ length: 36 }, (_, i) => {
		const sign = Math.floor(i / 3);
		// Fire, earth, air, water: the order of the suits is the order of the signs.
		const suit = sign % 4;
		const rank = number.format(2 + (sign % 3) * 3 + (i % 3));
		return { label: `${suits[suit]} ${rank}`, short: `${rank}${shorts[suit]}` };
	});
	// Decans divide the signs, so they follow the chart's own zodiac without a shift.
	return equalSectors(0, cards);
}

function sectorsOf(
	layer: Layer,
	natal: Chart,
	moment: number,
	zone: string,
	locale: string,
	birthDate?: string
): Sector[] {
	const { zodiac } = natal.input.settings;
	const copy = i18n.m.wheelLayers;
	/** Moves a tropical longitude into the chart's zodiac. */
	const shift = () => (zodiac === 'sidereal-lahiri' ? -ayanamsa(moment) : 0);

	switch (layer) {
		case 'gates': {
			const number = new Intl.NumberFormat(locale);
			const names = GATES.map((gate) => number.format(gate));
			return equalSectors(
				GATES_START + shift(),
				names.map((short) => ({ label: `${copy.gates} · ${short}`, short }))
			);
		}
		case 'numerology':
			return numerologySectors(natal, moment, zone, locale, birthDate);
		case 'chinese': {
			// Twelve equal solar months, not the months of the Chinese lunar calendar.
			if (copy.animals.length !== 12) return [];
			const shorts = shortNames(copy.animals);
			return equalSectors(
				TIGER_START + shift(),
				copy.animals.map((label, i) => ({ label, short: shorts[i] }))
			);
		}
		case 'hebrew':
			// Copies, so that neither the sort nor the caller can change the cached year.
			return monthSectors('hebrew', zodiac, moment, zone, locale)
				.map((sector) => ({ ...sector }))
				.sort(byStart);
		case 'vedic': {
			// The nakshatras are sidereal: on a tropical wheel Ashwini begins one ayanamsa after 0° Aries.
			const names = i18n.m.vedic.nakshatras;
			if (names.length !== 27) return [];
			const number = new Intl.NumberFormat(locale);
			// Numbers, because several names share a beginning (Purva, Uttara).
			return equalSectors(
				zodiac === 'tropical' ? ayanamsa(moment) : 0,
				names.map((label, i) => ({ label, short: number.format(i + 1) }))
			);
		}
		case 'tarot':
			return tarotSectors(copy.suits, locale);
	}
}

/**
 * One ring of the wheel as sectors in order of longitude, together exactly one full circle. `moment` is a Julian Day (UT).
 * `zone` decides the civil dates, except for the birth date entered on the form, and `locale` is an Intl tag.
 *
 * Empty when the ring cannot be calculated: a bad moment, zone or locale, a calendar the browser lacks, or the ephemeris
 * not loaded yet.
 */
export function layerSectors(
	layer: Layer,
	natal: Chart,
	moment: number,
	zone: string,
	locale: string,
	birthDate?: string
): Sector[] {
	if (!Number.isFinite(moment)) return [];
	try {
		return sectorsOf(layer, natal, moment, zone, locale, birthDate);
	} catch {
		return [];
	}
}
