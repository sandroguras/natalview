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

/** An ISO date as the form shows it: DD.MM.YYYY. */
export function formatDateText(iso: string): string {
	const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
}

/**
 * Formats what is typed into the date field as DD.MM.YYYY: dots appear after the day and the month,
 * a separator after one digit pads it ("1." → "01."), and a dot typed right after an automatic one is
 * ignored. With `deleting`, a trailing dot is dropped so Backspace can remove it.
 */
export function maskDateInput(raw: string, deleting = false): string {
	const parts = ['', '', ''];
	let i = 0;
	for (const ch of raw) {
		if (/\d/.test(ch)) {
			if (i === 2) {
				if (parts[2].length < 4) parts[2] += ch;
				continue;
			}
			parts[i] += ch;
			if (parts[i].length === 2) i++;
		} else if (/[./\-\s,]/.test(ch) && i < 2 && parts[i].length === 1) {
			parts[i] = '0' + parts[i];
			i++;
		}
	}
	let out = parts[0];
	if (i >= 1) out += '.' + parts[1];
	if (i >= 2) out += '.' + parts[2];
	return deleting ? out.replace(/\.$/, '') : out;
}

/**
 * Reads DD.MM.YYYY (or DD.MM.YY) as an ISO date. A two-digit year is the most recent such year that is
 * not in the future. Null while incomplete; 'invalid' for a date that does not exist (31.02).
 */
export function parseDateText(text: string, today: string): string | 'invalid' | null {
	const m = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/);
	if (!m) return null;
	let year = m[3];
	if (year.length === 2) {
		const yy = Number(year);
		const century = Number(today.slice(0, 2));
		year = String((yy <= Number(today.slice(2, 4)) ? century : century - 1) * 100 + yy);
	}
	return composeDate(m[1], m[2], year) ?? 'invalid';
}
