import { currentPeriod, type Antar, type Maha } from './dasha';

const MS_PER_DAY = 86400000;
const UNIX_EPOCH_JD = 2440587.5;

/** The Julian day of a moment (the visitor's clock, by default). */
export function jdNow(date: Date = new Date()): number {
	return date.getTime() / MS_PER_DAY + UNIX_EPOCH_JD;
}

export function jdToDate(jd: number): Date {
	return new Date((jd - UNIX_EPOCH_JD) * MS_PER_DAY);
}

/**
 * "Feb 2027" in the page's language. The month is short on purpose: some languages put the date after "until"
 * and a long month name would need another grammatical case. No day is shown, as the periods are not that exact.
 */
export function monthYear(jd: number, intl: string): string {
	return new Intl.DateTimeFormat(intl, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(jdToDate(jd));
}

/**
 * A month and year for inside a sentence ("until October 2030"). The month is the long one, in the form the
 * language uses beside a day number (Russian "октября"), with the day itself and its separator dropped.
 */
export function monthYearWithin(jd: number, intl: string): string {
	const parts = new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).formatToParts(jdToDate(jd));
	const i = parts.findIndex((p) => p.type === 'day');
	const drop = new Set([i]);
	if (i + 1 < parts.length && parts[i + 1].type === 'literal') drop.add(i + 1);
	else if (i > 0 && parts[i - 1].type === 'literal') drop.add(i - 1);
	return parts.filter((_, k) => !drop.has(k)).map((p) => p.value).join('').trim();
}

export interface DashaRow { maha: Maha; startYear: number; current: boolean }

/**
 * The running period and the nine rows of the timeline. `now` is null before birth and after the 120 years; then
 * no row is current. The first period began before birth, so its row shows the birth year (the local one, which can differ from the UTC year).
 */
export function dashaView(mahas: Maha[], birthJd: number, nowJd: number, birthYear: number): { now: { maha: Maha; antar: Antar } | null; rows: DashaRow[] } {
	const now = nowJd < birthJd ? null : currentPeriod(mahas, nowJd);
	const rows = mahas.map((maha, i) => ({
		maha,
		startYear: i === 0 ? birthYear : jdToDate(maha.startJd).getUTCFullYear(),
		current: now !== null && now.maha === maha
	}));
	return { now, rows };
}
