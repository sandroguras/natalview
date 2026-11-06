import { describe, expect, it } from 'vitest';
import { dateEcho, formatDateText, isFutureDate, maskDate, maskDateInput, parseDateText, todayIso } from './dates';

describe('todayIso', () => {
	it('uses the local calendar date', () => expect(todayIso(new Date(2026, 10, 5, 23, 30))).toBe('2026-11-05'));
	it('pads month and day', () => expect(todayIso(new Date(2027, 0, 9))).toBe('2027-01-09'));
});

describe('isFutureDate', () => {
	it('rejects tomorrow', () => expect(isFutureDate('2026-11-06', '2026-11-05')).toBe(true));
	it('accepts today', () => expect(isFutureDate('2026-11-05', '2026-11-05')).toBe(false));
	it('accepts the past', () => expect(isFutureDate('1990-03-10', '2026-11-05')).toBe(false));
});

describe('isAllowedBirthDate', () => {
	it('starts at 1 January 1900', async () => {
		const { isAllowedBirthDate, MIN_BIRTH_DATE } = await import('./dates');
		expect(MIN_BIRTH_DATE).toBe('1900-01-01');
		expect(isAllowedBirthDate('1900-01-01', '2026-11-05')).toBe(true);
		expect(isAllowedBirthDate('1899-12-31', '2026-11-05')).toBe(false);
	});
	it('ends today', async () => {
		const { isAllowedBirthDate } = await import('./dates');
		expect(isAllowedBirthDate('2026-11-05', '2026-11-05')).toBe(true);
		expect(isAllowedBirthDate('2026-11-06', '2026-11-05')).toBe(false);
	});
});

describe('composeDate', () => {
	it('builds an ISO date from day, month and year', async () => {
		const { composeDate } = await import('./dates');
		expect(composeDate('23', '8', '1979')).toBe('1979-08-23');
		expect(composeDate('3', '11', '2001')).toBe('2001-11-03');
	});
	it('rejects incomplete or impossible dates', async () => {
		const { composeDate } = await import('./dates');
		expect(composeDate('', '8', '1979')).toBeNull();
		expect(composeDate('23', '', '1979')).toBeNull();
		expect(composeDate('23', '8', '79')).toBeNull();
		expect(composeDate('31', '2', '1990')).toBeNull();
		expect(composeDate('29', '2', '1900')).toBeNull();
		expect(composeDate('29', '2', '2000')).toBe('2000-02-29');
		expect(composeDate('0', '8', '1979')).toBeNull();
		expect(composeDate('1x', '8', '1979')).toBeNull();
	});
});

describe('maskDateInput', () => {
	it('adds the dots as digits are typed', () => {
		expect(maskDateInput('1', 'dmy')).toBe('1');
		expect(maskDateInput('23', 'dmy')).toBe('23.');
		expect(maskDateInput('2308', 'dmy')).toBe('23.08.');
		expect(maskDateInput('23081979', 'dmy')).toBe('23.08.1979');
		expect(maskDateInput('230819791', 'dmy')).toBe('23.08.1979');
	});
	it('pads a one-digit day or month when a separator is typed', () => {
		expect(maskDateInput('1.', 'dmy')).toBe('01.');
		expect(maskDateInput('1.8.79', 'dmy')).toBe('01.08.79');
		expect(maskDateInput('7/8/1979', 'dmy')).toBe('07.08.1979');
		expect(maskDateInput('23 08 79', 'dmy')).toBe('23.08.79');
	});
	it('ignores a dot typed right after an automatic one', () => {
		expect(maskDateInput('23..', 'dmy')).toBe('23.');
		expect(maskDateInput('23.08..79', 'dmy')).toBe('23.08.79');
	});
	it('lets a trailing dot be deleted', () => {
		expect(maskDateInput('23', 'dmy', true)).toBe('23');
		expect(maskDateInput('23.08', 'dmy', true)).toBe('23.08');
	});
});

describe('parseDateText', () => {
	const today = '2026-11-06';
	it('reads day.month.year', () => {
		expect(parseDateText('23.08.1979', today, 'dmy')).toBe('1979-08-23');
		expect(parseDateText('01.08.79', today, 'dmy')).toBe('1979-08-01');
	});
	it('turns a two-digit year into the most recent year that is not in the future', () => {
		expect(parseDateText('23.08.26', today, 'dmy')).toBe('2026-08-23');
		expect(parseDateText('23.08.27', today, 'dmy')).toBe('1927-08-23');
		expect(parseDateText('23.08.00', today, 'dmy')).toBe('2000-08-23');
	});
	it('is null while incomplete', () => {
		for (const t of ['', '23', '23.', '23.08.', '23.08.197']) expect(parseDateText(t, today, 'dmy')).toBeNull();
	});
	it('reports a date that does not exist', () => {
		expect(parseDateText('31.02.1990', today, 'dmy')).toBe('invalid');
		expect(parseDateText('00.05.1990', today, 'dmy')).toBe('invalid');
		expect(parseDateText('17.13.1990', today, 'dmy')).toBe('invalid');
	});
});

describe('formatDateText', () => {
	it('shows an ISO date as DD.MM.YYYY', () => {
		expect(formatDateText('1979-08-23', 'dmy')).toBe('23.08.1979');
		expect(formatDateText('', 'dmy')).toBe('');
	});
});

describe('year-first dates (Japanese, Chinese)', () => {
	const today = '2026-11-06';
	it('adds the dots after the year and the month', () => {
		expect(maskDateInput('1990', 'ymd')).toBe('1990.');
		expect(maskDateInput('19900310', 'ymd')).toBe('1990.03.10');
		expect(maskDateInput('1990.3.10', 'ymd')).toBe('1990.03.10');
		expect(maskDateInput('1990.03', 'ymd', true)).toBe('1990.03');
	});
	it('reads year.month.day and writes it back the same way', () => {
		expect(parseDateText('1990.3.10', today, 'ymd')).toBe('1990-03-10');
		expect(parseDateText('1990.02.31', today, 'ymd')).toBe('invalid');
		expect(parseDateText('90.03.10', today, 'ymd')).toBeNull();
		expect(formatDateText('1990-03-10', 'ymd')).toBe('1990.03.10');
	});
});

describe('full-width digits (Japanese and Chinese input methods)', () => {
	it('reads them like ordinary digits', () => {
		expect(maskDateInput('１９９００３１０', 'ymd')).toBe('1990.03.10');
		expect(maskDateInput('１０．０３．１９９０', 'dmy')).toBe('10.03.1990');
	});
});

describe('dateEcho', () => {
	it('writes the date in words in the visitor\'s language', () => {
		expect(dateEcho('1990-03-10', 'en-GB')).toBe('10 March 1990');
		expect(dateEcho('1990-03-10', 'ru')).toContain('марта');
		expect(dateEcho('1990-03-10', 'ja')).toContain('1990年3月10日');
		expect(dateEcho('1990-03-10', 'de')).toContain('März');
	});
	it('drops the year abbreviation Russian and Ukrainian add after the year', () => {
		expect(dateEcho('1990-03-10', 'ru')).toBe('10 марта 1990');
		expect(dateEcho('1990-03-10', 'uk')).toBe('10 березня 1990');
		expect(dateEcho('1990-03-10', 'ja')).toBe('1990年3月10日');
		expect(dateEcho('1990-03-10', 'zh-CN')).toBe('1990年3月10日');
	});
	it('does not shift the day in time zones west of UTC', () => {
		expect(dateEcho('1990-01-01', 'en-GB')).toBe('1 January 1990');
	});
});

describe('maskDate: impossible day or month cannot be typed', () => {
	it('a month digit that cannot follow is not accepted, and says which part it was', () => {
		expect(maskDate('2315', 'dmy')).toEqual({ text: '23.1', rejected: 'month' });
		expect(maskDate('2300', 'dmy')).toEqual({ text: '23.0', rejected: 'month' });
		expect(maskDate('2312', 'dmy')).toEqual({ text: '23.12.', rejected: null });
		expect(maskDate('2310', 'dmy')).toEqual({ text: '23.10.', rejected: null });
	});
	it('a month starting with 2–9 is padded and moves on to the year', () => {
		expect(maskDate('235', 'dmy')).toEqual({ text: '23.05.', rejected: null });
		expect(maskDate('2351979', 'dmy')).toEqual({ text: '23.05.1979', rejected: null });
	});
	it('a day starting with 4–9 is padded; after 3 only 0 or 1; no day 00', () => {
		expect(maskDate('7', 'dmy')).toEqual({ text: '07.', rejected: null });
		expect(maskDate('35', 'dmy')).toEqual({ text: '3', rejected: 'day' });
		expect(maskDate('31', 'dmy')).toEqual({ text: '31.', rejected: null });
		expect(maskDate('00', 'dmy')).toEqual({ text: '0', rejected: 'day' });
		expect(maskDate('29', 'dmy')).toEqual({ text: '29.', rejected: null });
	});
	it('stops at a rejected digit rather than guessing what follows (a pasted 15.17.1979 is not turned into January)', () => {
		expect(maskDate('15.17.1979', 'dmy')).toEqual({ text: '15.1', rejected: 'month' });
	});
	it('year first: month and day follow the same rules', () => {
		expect(maskDate('19795', 'ymd')).toEqual({ text: '1979.05.', rejected: null });
		expect(maskDate('1979054', 'ymd')).toEqual({ text: '1979.05.04', rejected: null });
		expect(maskDate('197913', 'ymd')).toEqual({ text: '1979.1', rejected: 'month' });
		expect(maskDate('1979.02.35', 'ymd')).toEqual({ text: '1979.02.3', rejected: 'day' });
	});
	it('a day that does not exist in that month (31.04) is still left to the "no such date" check', () => {
		expect(maskDate('31041979', 'dmy')).toEqual({ text: '31.04.1979', rejected: null });
		expect(parseDateText('31.04.1979', '2026-11-06', 'dmy')).toBe('invalid');
	});
	it('maskDateInput gives the same text', () => {
		expect(maskDateInput('2315', 'dmy')).toBe('23.1');
	});
});
