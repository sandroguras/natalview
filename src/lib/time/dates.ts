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
