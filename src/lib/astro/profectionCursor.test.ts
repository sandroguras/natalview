import { describe, expect, it } from 'vitest';
import { cursorAt, fromMinute, monthStart, toMinute } from './profectionCursor';
import { birthday, MAX_PROFECTION_AGE, profectionYear } from './profections';

const MINUTE = 1 / 1440;
const SECOND = 1 / 86_400;
/** One floating point step for a modern Julian day. */
const JD_STEP = 2 ** -31;

function at(value: string): number {
	const jd = fromMinute(value);
	if (jd === null) throw new Error(`Invalid fixture: ${value}`);
	return jd;
}

function monthsOf(birth: number, age: number) {
	const year = profectionYear(birth, 0, age);
	if (!year) throw new Error(`No profection year for age ${age}`);
	return year.months;
}

describe('fromMinute and toMinute', () => {
	it('reads known UTC moments', () => {
		expect(fromMinute('1970-01-01T00:00')).toBe(2440587.5);
		expect(fromMinute('2000-01-01T12:00')).toBe(2451545);
	});

	it.each([
		'1900-02-28T23:59',
		'1969-12-31T23:59',
		'2000-02-29T00:00',
		'2024-02-29T23:59',
		'2024-12-31T23:59',
		'2225-07-04T06:07'
	])('round trips %s', (value) => {
		expect(toMinute(at(value))).toBe(value);
	});

	it('rounds to the nearest minute', () => {
		const jd = at('2024-05-10T08:15');
		expect(toMinute(jd + 29 * SECOND)).toBe('2024-05-10T08:15');
		expect(toMinute(jd + 31 * SECOND)).toBe('2024-05-10T08:16');
		expect(toMinute(jd - 29 * SECOND)).toBe('2024-05-10T08:15');
	});

	it('rolls over days, leap days and years', () => {
		expect(toMinute(at('2023-12-31T23:59') + 31 * SECOND)).toBe('2024-01-01T00:00');
		expect(toMinute(at('2024-02-28T23:59') + MINUTE)).toBe('2024-02-29T00:00');
		expect(toMinute(at('2024-02-29T23:59') + MINUTE)).toBe('2024-03-01T00:00');
		expect(toMinute(at('2023-02-28T23:59') + MINUTE)).toBe('2023-03-01T00:00');
	});

	it.each([
		'',
		'not a date',
		'2024-05-10',
		'2024-05-10 08:15',
		'2024-5-10T08:15',
		'2024-05-10T08:15:00',
		'2024-05-10T08:15Z',
		' 2024-05-10T08:15',
		'2024-05-10T08:15\n',
		'2023-02-29T12:00',
		'1900-02-29T12:00',
		'2024-02-30T12:00',
		'2024-04-31T12:00',
		'2024-00-10T12:00',
		'2024-13-10T12:00',
		'2024-05-00T12:00',
		'2024-05-32T12:00',
		'2024-05-10T24:00',
		'2024-05-10T12:60'
	])('rejects %j', (value) => {
		expect(fromMinute(value)).toBeNull();
	});
});

describe('monthStart', () => {
	const whole = at('2024-05-10T08:15');

	it('keeps a whole minute despite floating point noise', () => {
		for (const steps of [-4, -1, 0, 1, 4]) {
			expect(monthStart(whole + steps * JD_STEP)).toBe(whole);
		}
	});

	it('moves a boundary inside a minute up to the next one', () => {
		const next = at('2024-05-10T08:16');
		expect(monthStart(whole + SECOND)).toBe(next);
		expect(monthStart(whole + 59 * SECOND)).toBe(next);
	});

	it('rolls over the year', () => {
		expect(monthStart(at('2023-12-31T23:59') + SECOND)).toBe(at('2024-01-01T00:00'));
	});
});

describe('cursorAt', () => {
	const births = ['1990-06-15T14:37', '2000-02-29T12:00', '1999-12-31T23:59'];

	it.each(births)('starts at birth for %s', (value) => {
		const birth = at(value);
		expect(cursorAt(birth, birth)).toEqual({ age: 0, part: 0, jd: birth });
	});

	it.each(births)('finds every month from its first selectable minute for %s', (value) => {
		const birth = at(value);
		for (const age of [0, 1, 4, 37, MAX_PROFECTION_AGE]) {
			const months = monthsOf(birth, age);
			expect(months).toHaveLength(12);

			months.forEach((month, part) => {
				const selected = at(toMinute(monthStart(month.start)));
				expect(cursorAt(birth, selected)).toMatchObject({ age, part });

				if (part > 0) {
					expect(cursorAt(birth, selected - MINUTE)).toMatchObject({ age, part: part - 1 });
				}
			});
		}
	});

	it('treats exact boundaries as half-open', () => {
		const birth = at('1990-06-15T14:37');
		const month = monthsOf(birth, 30)[5];

		expect(cursorAt(birth, month.start)).toMatchObject({ age: 30, part: 5 });
		expect(cursorAt(birth, month.start - SECOND)).toMatchObject({ age: 30, part: 4 });
		expect(cursorAt(birth, month.end - SECOND)).toMatchObject({ age: 30, part: 5 });
		expect(cursorAt(birth, month.end)).toMatchObject({ age: 30, part: 6 });
	});

	it('keeps the exact moment without rounding it to a minute', () => {
		const birth = at('1990-06-15T14:37');
		const exact = at('2024-05-10T08:15') + 17 * SECOND;
		expect(cursorAt(birth, exact).jd).toBe(exact);
	});

	it.each(births)('rolls over to the next year on the birthday for %s', (value) => {
		const birth = at(value);
		for (const age of [1, 2, 3, 4, 100]) {
			const boundary = birthday(birth, age);
			expect(cursorAt(birth, boundary)).toMatchObject({ age, part: 0 });
			expect(cursorAt(birth, boundary - MINUTE)).toMatchObject({ age: age - 1, part: 11 });
		}
	});

	it('returns to 29 February in a leap year', () => {
		const birth = at('2000-02-29T12:00');
		expect(cursorAt(birth, at('2004-02-29T12:00'))).toMatchObject({ age: 4, part: 0 });
		expect(cursorAt(birth, at('2004-02-29T11:59'))).toMatchObject({ age: 3, part: 11 });
	});

	it('clamps moments before birth and missing numbers to birth', () => {
		const birth = at('1990-06-15T14:37');
		const first = { age: 0, part: 0, jd: birth };
		expect(cursorAt(birth, birth - MINUTE)).toEqual(first);
		expect(cursorAt(birth, -Infinity)).toEqual(first);
		expect(cursorAt(birth, NaN)).toEqual(first);
	});

	it.each(births)('clamps to one minute before the 201st birthday for %s', (value) => {
		const birth = at(value);
		const end = birthday(birth, MAX_PROFECTION_AGE + 1);
		const last = { age: MAX_PROFECTION_AGE, part: 11, jd: end - MINUTE };

		expect(cursorAt(birth, end - MINUTE)).toEqual(last);
		expect(cursorAt(birth, end)).toEqual(last);
		expect(cursorAt(birth, Infinity)).toEqual(last);

		const earlier = end - 2 * MINUTE;
		expect(cursorAt(birth, earlier).jd).toBe(earlier);
	});
});
