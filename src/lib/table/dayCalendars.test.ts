import { afterEach, describe, expect, it, vi } from 'vitest';
import { SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import { LOCALE_INFO, LOCALES } from '$lib/i18n/locales';
import { calendarRows, civilDate, maya, personalDay } from './dayCalendars';

const jd = (utc: string) => Date.parse(utc) / 86_400_000 + 2440587.5;
const valueOf = (iso: string, id: string, intl = 'en-GB') =>
	calendarRows(iso, intl).find((row) => row.id === id)?.value;

const BAD_DATES = ['', '2026-2-3', '2026-02-30', '2025-02-29', '2026-13-01', '0000-01-01', '2026-01-01T00:00', 'x'];

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('civilDate', () => {
	it('changes the date at local midnight', () => {
		expect(civilDate(jd('2026-12-30T00:00:00Z'), 'UTC')).toBe('2026-12-30');
		expect(civilDate(jd('2026-12-29T23:59:00Z'), 'UTC')).toBe('2026-12-29');
		expect(civilDate(jd('2026-12-30T05:00:00Z'), 'America/New_York')).toBe('2026-12-30');
		expect(civilDate(jd('2026-12-30T04:59:00Z'), 'America/New_York')).toBe('2026-12-29');
	});

	it('keeps midnight on its day despite Julian day rounding', () => {
		for (let day = 0; day < 1000; day++) {
			const iso = new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10);
			expect(civilDate(jd(`${iso}T00:00:00Z`), 'UTC')).toBe(iso);
		}
	});

	it('follows both sides of the International Date Line', () => {
		const moment = jd('2026-12-30T10:30:00Z');
		expect(civilDate(moment, 'Pacific/Kiritimati')).toBe('2026-12-31');
		expect(civilDate(moment, 'UTC')).toBe('2026-12-30');
		expect(civilDate(moment, 'Pacific/Pago_Pago')).toBe('2026-12-29');
	});

	it('skips the day Samoa skipped when it crossed the line', () => {
		expect(civilDate(jd('2011-12-30T09:59:00Z'), 'Pacific/Apia')).toBe('2011-12-29');
		expect(civilDate(jd('2011-12-30T10:00:00Z'), 'Pacific/Apia')).toBe('2011-12-31');
	});

	it('covers the ephemeris range and pads early years', () => {
		expect(civilDate(SKY_FROM, 'UTC')).toBe('1800-01-02');
		expect(civilDate(SKY_UNTIL, 'UTC')).toBe('2400-01-01');
		expect(civilDate(SKY_UNTIL, 'Pacific/Pago_Pago')).toBe('2399-12-31');
		expect(civilDate(jd('0101-01-01T12:00:00Z'), 'UTC')).toBe('0101-01-01');
	});

	it('rejects invalid moments and time zones', () => {
		for (const moment of [NaN, Infinity, -Infinity, 0, 1e9]) {
			expect(() => civilDate(moment, 'UTC')).toThrow(RangeError);
		}
		for (const zone of ['', 'Mars/Olympus']) {
			expect(() => civilDate(SKY_FROM, zone)).toThrow(RangeError);
		}
	});
});

describe('calendarRows', () => {
	it.each(LOCALES)('lists distinct, named calendars in %s', (locale) => {
		const { intl } = LOCALE_INFO[locale];
		const expected = calendarRows('2026-12-30', 'en-GB').map(({ id }) => id);
		// Both ends of the clock's range, a Chinese leap month and an ordinary day.
		for (const iso of ['1800-01-01', '2025-08-01', '2026-12-30', '2400-01-01']) {
			const rows = calendarRows(iso, intl);
			const ids = rows.map(({ id }) => id);
			expect(ids).toEqual(expected);
			expect(ids.slice(0, 4)).toEqual(['chinese', 'hebrew', 'islamic-civil', 'persian']);
			expect(new Set(ids).size).toBe(ids.length);
			expect(ids).not.toContain('gregory');
			expect(ids).not.toContain('iso8601');
			for (const { label, value } of rows) {
				expect(label.trim()).not.toBe('');
				expect(value).not.toBe('');
				expect(value).not.toMatch(/ERA\d/);
			}
		}
	});

	it('translates calendar names', () => {
		const label = (intl: string) => calendarRows('2026-12-30', intl)[0].label;
		expect(label('ru')).toMatch(/\p{Script=Cyrillic}/u);
		expect(label('ja')).toMatch(/\p{Script=Han}/u);
	});

	it('starts each new year on the right civil day', () => {
		expect(valueOf('2024-02-09', 'chinese')).toMatch(/2023/);
		expect(valueOf('2024-02-10', 'chinese')).toMatch(/2024/);
		expect(valueOf('2024-10-02', 'hebrew')).toMatch(/5784/);
		expect(valueOf('2024-10-03', 'hebrew')).toMatch(/5785/);
		expect(valueOf('2024-07-07', 'islamic-civil')).toMatch(/1445/);
		expect(valueOf('2024-07-08', 'islamic-civil')).toMatch(/1446/);
		expect(valueOf('2024-03-19', 'persian')).toMatch(/1402/);
		expect(valueOf('2024-03-20', 'persian')).toMatch(/1403/);
	});

	it('falls back to English names without Intl.DisplayNames', () => {
		// Rows are cached by language, so this one must not appear in the other tests.
		vi.stubGlobal('Intl', { DateTimeFormat: Intl.DateTimeFormat });
		expect(
			calendarRows('2026-12-30', 'en-NZ')
				.slice(0, 4)
				.map(({ label }) => label)
		).toEqual(['Chinese', 'Hebrew', 'Islamic (civil)', 'Persian']);
	});

	it('rejects impossible dates and malformed language tags', () => {
		for (const iso of BAD_DATES) expect(() => calendarRows(iso, 'en-GB')).toThrow(RangeError);
		expect(() => calendarRows('2026-12-30', 'not_a_tag')).toThrow(RangeError);
	});
});

describe('maya', () => {
	it.each([
		['2012-12-20', '12.19.19.17.19 3 Kawak'],
		['2012-12-21', '13.0.0.0.0 4 Ajaw'],
		['2012-12-22', '13.0.0.0.1 5 Imix'],
		['2026-12-30', '13.0.14.4.2 4 Ik’']
	])('converts %s', (iso, expected) => {
		expect(maya(iso)).toBe(expected);
	});

	it('repeats the Tzolkin day after 260 days and not before', () => {
		const start = Date.UTC(2026, 0, 1);
		const tzolkin = Array.from({ length: 261 }, (_, day) =>
			maya(new Date(start + day * 86_400_000).toISOString().slice(0, 10)).replace(/^\S+ /, '')
		);
		expect(new Set(tzolkin).size).toBe(260);
		expect(tzolkin[260]).toBe(tzolkin[0]);
	});

	it('covers the clock range and rejects impossible dates', () => {
		for (const iso of ['1800-01-01', '2400-01-01']) expect(maya(iso)).toMatch(/^\d+(\.\d+){4} \d+ \S+$/);
		for (const iso of BAD_DATES) expect(() => maya(iso)).toThrow(RangeError);
	});
});

describe('personalDay', () => {
	it('returns every step down to a single digit', () => {
		expect(personalDay('2000-01-01', '2000-01-01')).toEqual([6]);
		expect(personalDay('2000-01-01', '2026-12-30')).toEqual([18, 9]);
		expect(personalDay('2000-09-29', '1999-09-29')).toEqual([68, 14, 5]);
	});

	it('ignores the birth year', () => {
		expect(personalDay('1900-09-29', '2026-12-30')).toEqual(personalDay('2000-09-29', '2026-12-30'));
	});

	it('ends on the digital root of the sum', () => {
		for (let day = 0; day < 366; day++) {
			const iso = new Date(Date.UTC(2028, 0, 1 + day)).toISOString().slice(0, 10);
			const steps = personalDay('2000-02-29', iso);
			expect(steps.at(-1)).toBe(1 + ((steps[0] - 1) % 9));
		}
	});

	it('rejects impossible dates without repeating them', () => {
		for (const bad of BAD_DATES) {
			expect(() => personalDay(bad, '2026-12-30')).toThrow(RangeError);
			expect(() => personalDay('2000-01-01', bad)).toThrow(RangeError);
		}
		expect(() => personalDay('2001-02-29', '2026-12-30')).toThrow(/^(?!.*2001)/);
	});
});
