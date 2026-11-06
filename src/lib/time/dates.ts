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

export type DateOrder = 'dmy' | 'ymd';

/** An ISO date as the form shows it: DD.MM.YYYY, or YYYY.MM.DD for year-first languages. */
export function formatDateText(iso: string, order: DateOrder): string {
	const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!m) return '';
	return order === 'ymd' ? `${m[1]}.${m[2]}.${m[3]}` : `${m[3]}.${m[2]}.${m[1]}`;
}

/**
 * Formats what is typed into the date field: dots appear after the first two parts, a separator after one
 * digit pads it ("1." → "01."), and a dot typed right after an automatic one is ignored. With `deleting`,
 * a trailing dot is dropped so Backspace can remove it. Year-first order fills four year digits first.
 * Full-width digits (Japanese/Chinese input methods) count as ordinary ones.
 */
export function maskDateInput(raw: string, order: DateOrder, deleting = false): string {
	const size = order === 'ymd' ? [4, 2, 2] : [2, 2, 4];
	const parts = ['', '', ''];
	let i = 0;
	// NFKC turns full-width digits and dots from Japanese/Chinese input methods (１９９０．３) into 1990.3.
	for (const ch of raw.normalize('NFKC')) {
		if (/\d/.test(ch)) {
			if (i === 2) {
				if (parts[2].length < size[2]) parts[2] += ch;
				continue;
			}
			parts[i] += ch;
			if (parts[i].length === size[i]) i++;
		} else if (/[./\-\s,]/.test(ch) && i < 2 && parts[i].length > 0 && parts[i].length < size[i] && size[i] === 2) {
			parts[i] = parts[i].padStart(2, '0');
			i++;
		}
	}
	let out = parts[0];
	if (i >= 1) out += '.' + parts[1];
	if (i >= 2) out += '.' + parts[2];
	return deleting ? out.replace(/\.$/, '') : out;
}

/**
 * Reads the typed date as ISO. Day-first: DD.MM.YYYY or DD.MM.YY, where a two-digit year is the most recent
 * such year that is not in the future. Year-first: YYYY.MM.DD. Null while incomplete; 'invalid' for a date
 * that does not exist (31.02).
 */
export function parseDateText(text: string, today: string, order: DateOrder): string | 'invalid' | null {
	if (order === 'ymd') {
		const m = text.match(/^(\d{4})\.(\d{1,2})\.(\d{1,2})$/);
		return m ? (composeDate(m[3], m[2], m[1]) ?? 'invalid') : null;
	}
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

/**
 * The date in words in the visitor's language ("10 March 1990", "10 марта 1990", "1990年3月10日"). When the year
 * comes last, whatever follows it is dropped: Russian "г." and Ukrainian "р." add width and nothing else.
 */
export function dateEcho(iso: string, intlLocale: string): string {
	const [y, m, d] = iso.split('-').map(Number);
	const parts = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'long', timeZone: 'UTC' }).formatToParts(Date.UTC(y, m - 1, d));
	const last = parts.findLastIndex((p) => p.type !== 'literal');
	const kept = parts[last]?.type === 'year' ? parts.slice(0, last + 1) : parts;
	return kept.map((p) => p.value).join('');
}
