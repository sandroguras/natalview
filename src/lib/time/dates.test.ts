import { describe, expect, it } from 'vitest';
import { formatDateText, isFutureDate, maskDateInput, parseDateText, todayIso } from './dates';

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
		expect(maskDateInput('1')).toBe('1');
		expect(maskDateInput('23')).toBe('23.');
		expect(maskDateInput('2308')).toBe('23.08.');
		expect(maskDateInput('23081979')).toBe('23.08.1979');
		expect(maskDateInput('230819791')).toBe('23.08.1979');
	});
	it('pads a one-digit day or month when a separator is typed', () => {
		expect(maskDateInput('1.')).toBe('01.');
		expect(maskDateInput('1.8.79')).toBe('01.08.79');
		expect(maskDateInput('7/8/1979')).toBe('07.08.1979');
		expect(maskDateInput('23 08 79')).toBe('23.08.79');
	});
	it('ignores a dot typed right after an automatic one', () => {
		expect(maskDateInput('23..')).toBe('23.');
		expect(maskDateInput('23.08..79')).toBe('23.08.79');
	});
	it('lets a trailing dot be deleted', () => {
		expect(maskDateInput('23', true)).toBe('23');
		expect(maskDateInput('23.08', true)).toBe('23.08');
	});
});

describe('parseDateText', () => {
	const today = '2026-11-06';
	it('reads day.month.year', () => {
		expect(parseDateText('23.08.1979', today)).toBe('1979-08-23');
		expect(parseDateText('01.08.79', today)).toBe('1979-08-01');
	});
	it('turns a two-digit year into the most recent year that is not in the future', () => {
		expect(parseDateText('23.08.26', today)).toBe('2026-08-23');
		expect(parseDateText('23.08.27', today)).toBe('1927-08-23');
		expect(parseDateText('23.08.00', today)).toBe('2000-08-23');
	});
	it('is null while incomplete', () => {
		for (const t of ['', '23', '23.', '23.08.', '23.08.197']) expect(parseDateText(t, today)).toBeNull();
	});
	it('reports a date that does not exist', () => {
		expect(parseDateText('31.02.1990', today)).toBe('invalid');
		expect(parseDateText('00.05.1990', today)).toBe('invalid');
		expect(parseDateText('17.13.1990', today)).toBe('invalid');
	});
});

describe('formatDateText', () => {
	it('shows an ISO date as DD.MM.YYYY', () => {
		expect(formatDateText('1979-08-23')).toBe('23.08.1979');
		expect(formatDateText('')).toBe('');
	});
});
