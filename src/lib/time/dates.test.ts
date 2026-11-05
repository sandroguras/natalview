import { describe, expect, it } from 'vitest';
import { isFutureDate, todayIso } from './dates';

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
