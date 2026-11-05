const pad = (n: number) => String(n).padStart(2, '0');

/** Today's date in the visitor's own calendar, as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Both arguments are YYYY-MM-DD, so string order is date order. */
export function isFutureDate(date: string, today: string): boolean {
	return date > today;
}

/** Earliest birth date the form accepts (owner's choice; calculations are tested from 1900). */
export const MIN_BIRTH_DATE = '1900-01-01';

export function isAllowedBirthDate(date: string, today: string): boolean {
	return date >= MIN_BIRTH_DATE && !isFutureDate(date, today);
}

/** ISO date from separate day / month / year fields, or null when incomplete or impossible (31 February). */
export function composeDate(day: string, month: string, year: string): string | null {
	if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || !/^\d{4}$/.test(year)) return null;
	const d = Number(day);
	const m = Number(month);
	const y = Number(year);
	const dt = new Date(Date.UTC(y, m - 1, d));
	if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
	return `${year}-${pad(m)}-${pad(d)}`;
}

/** Fields for an ISO date, or null when there is no complete date. */
export function splitDate(iso: string): { day: string; month: string; year: string } | null {
	const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	return m ? { day: m[3], month: String(Number(m[2])), year: m[1] } : null;
}
