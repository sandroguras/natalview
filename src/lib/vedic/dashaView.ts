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
	const d = jdToDate(jd);
	return monthYearOf(d.getUTCFullYear(), d.getUTCMonth() + 1, intl);
}

/** A month (1 to 12) and year in the same short style as `monthYear`, for a local month such as the birth month. */
export function monthYearOf(year: number, month: number, intl: string): string {
	return new Intl.DateTimeFormat(intl, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 15)));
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

/** A local month: the year and the month, 1 to 12. */
export interface LocalMonth { year: number; month: number }

/** A sub-period as listed: the month and year it is shown starting in, and whether it is running now. */
export interface SubRow extends LocalMonth { antar: Antar; current: boolean }

export interface DashaRow { maha: Maha; startYear: number; current: boolean; sub: SubRow[] }

/** Why there is no current period: the clock is before the birth, or the 120 years are over. */
export type NoPeriod = 'before-birth' | 'ended';

/**
 * The running period and the nine rows of the timeline. `now` is null before birth and after the 120 years; then
 * no row is current and `none` says which. The first period began before birth, so its row shows the birth year
 * (the local one, which can differ from the UTC year); of its sub-periods, those over by birth are left out and
 * the one running at birth shows the birth month.
 */
export function dashaView(
	mahas: Maha[], birthJd: number, nowJd: number, birth: LocalMonth
): { now: { maha: Maha; antar: Antar } | null; none: NoPeriod | null; rows: DashaRow[] } {
	const now = nowJd < birthJd ? null : currentPeriod(mahas, nowJd);
	const none: NoPeriod | null = nowJd < birthJd ? 'before-birth' : now ? null : 'ended';
	const rows = mahas.map((maha, i) => ({
		maha,
		startYear: i === 0 ? birth.year : jdToDate(maha.startJd).getUTCFullYear(),
		current: now !== null && now.maha === maha,
		sub: maha.antar
			.filter((a) => a.endJd > birthJd)
			.map((antar): SubRow => {
				const d = jdToDate(antar.startJd);
				const start = antar.startJd <= birthJd ? birth : { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
				return { antar, ...start, current: now !== null && now.antar === antar };
			})
	}));
	return { now, none, rows };
}
