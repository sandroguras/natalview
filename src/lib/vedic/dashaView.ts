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

export interface DashaRow { maha: Maha; startYear: number; current: boolean }

/**
 * The running period and the nine rows of the timeline. `now` is null before birth and after the 120 years; then
 * no row is current. The first period began before birth, so its row shows the birth year.
 */
export function dashaView(mahas: Maha[], birthJd: number, nowJd: number): { now: { maha: Maha; antar: Antar } | null; rows: DashaRow[] } {
	const now = nowJd < birthJd ? null : currentPeriod(mahas, nowJd);
	const rows = mahas.map((maha, i) => ({
		maha,
		startYear: jdToDate(i === 0 ? Math.max(maha.startJd, birthJd) : maha.startJd).getUTCFullYear(),
		current: now !== null && now.maha === maha
	}));
	return { now, rows };
}
