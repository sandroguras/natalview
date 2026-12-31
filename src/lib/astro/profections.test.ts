import { describe, expect, it } from 'vitest';
import { ageAt, birthday, profectionYear } from './profections';

function jd(year: number, month: number, day: number, hour = 0): number {
	const date = new Date(0);
	date.setUTCFullYear(year, month - 1, day);
	date.setUTCHours(hour);
	return date.getTime() / 86_400_000 + 2440587.5;
}

function known(birth: number, rising: number, age: number) {
	const result = profectionYear(birth, rising, age);
	if (!result) throw new Error('Expected a profection');
	return result;
}

const birth = jd(2001, 6, 15, 18);
const leapBirth = jd(2000, 2, 29, 6);

describe('birthday', () => {
	it('keeps the UTC date and time of day', () => {
		expect(birthday(birth, 0)).toBe(birth);
		expect(birthday(birth, 30)).toBe(jd(2031, 6, 15, 18));
		expect(birthday(jd(2001, 1, 1), 1)).toBe(jd(2002, 1, 1));
		expect(birthday(jd(2001, 12, 31, 18), 1)).toBe(jd(2002, 12, 31, 18));
	});

	it('clamps Feb 29 only in common years', () => {
		expect(birthday(leapBirth, 1)).toBe(jd(2001, 2, 28, 6));
		expect(birthday(leapBirth, 4)).toBe(jd(2004, 2, 29, 6));
		expect(birthday(leapBirth, 100)).toBe(jd(2100, 2, 28, 6));
	});

	it('handles years 0 to 99 literally', () => {
		expect(birthday(jd(50, 3, 10, 12), 1)).toBe(jd(51, 3, 10, 12));
		expect(birthday(jd(99, 3, 10, 12), 1)).toBe(jd(100, 3, 10, 12));
	});

	it('rejects invalid input', () => {
		for (const age of [-1, 1.5, NaN, Infinity]) {
			expect(() => birthday(birth, age)).toThrow(RangeError);
		}
		for (const value of [NaN, Infinity]) {
			expect(() => birthday(value, 1)).toThrow(RangeError);
		}
	});
});

describe('ageAt', () => {
	it('changes exactly at the birthday', () => {
		const next = jd(2031, 6, 15, 18);
		expect(ageAt(birth, next - 0.001)).toBe(29);
		expect(ageAt(birth, next)).toBe(30);
	});

	it('returns 0 at birth and -1 at any earlier moment', () => {
		expect(ageAt(birth, birth)).toBe(0);
		expect(ageAt(birth, birth - 0.001)).toBe(-1);
		expect(ageAt(birth, jd(1950, 1, 1))).toBe(-1);
	});

	it('uses the clamped leap birthday', () => {
		const next = jd(2001, 2, 28, 6);
		expect(ageAt(leapBirth, next - 0.001)).toBe(0);
		expect(ageAt(leapBirth, next)).toBe(1);
	});

	it('rejects non-finite input', () => {
		expect(() => ageAt(NaN, birth)).toThrow(RangeError);
		expect(() => ageAt(birth, Infinity)).toThrow(RangeError);
	});
});

describe('profectionYear', () => {
	it('wraps houses and signs', () => {
		expect(known(birth, 10, 0)).toMatchObject({ age: 0, house: 1, sign: 10 });
		expect(known(birth, 10, 2)).toMatchObject({ house: 3, sign: 0, ruler: 'mars' });
		expect(known(birth, 10, 11)).toMatchObject({ house: 12, sign: 9 });
		expect(known(birth, 10, 12)).toMatchObject({ house: 1, sign: 10 });
		expect(known(birth, 0, 200)).toMatchObject({ age: 200, house: 9, sign: 8 });
	});

	it('uses every traditional ruler', () => {
		const rulers = Array.from({ length: 12 }, (_, rising) => known(birth, rising, 0).ruler);
		expect(rulers).toEqual([
			'mars',
			'venus',
			'mercury',
			'moon',
			'sun',
			'mercury',
			'venus',
			'mars',
			'jupiter',
			'saturn',
			'saturn',
			'jupiter'
		]);
	});

	it.each([
		{ from: leapBirth, age: 0, days: 365 },
		{ from: leapBirth, age: 3, days: 366 },
		{ from: birth, age: 29, days: 365 }
	])('splits a $days-day year into equal contiguous months', ({ from, age, days }) => {
		const year = known(from, 0, age);
		expect(year.start).toBe(birthday(from, age));
		expect(year.end).toBe(birthday(from, age + 1));
		expect(year.end - year.start).toBe(days);
		expect(year.months).toHaveLength(12);

		let cursor = year.start;
		for (const month of year.months) {
			expect(month.start).toBe(cursor);
			expect(month.end - month.start).toBeCloseTo(days / 12, 6);
			cursor = month.end;
		}
		expect(cursor).toBe(year.end);
	});

	it('advances months from the annual house and wraps', () => {
		const { months } = known(birth, 3, 10);
		expect(months.map(({ house }) => house)).toEqual([11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
		expect(months.map(({ sign }) => sign)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]);
		expect(months[0]?.ruler).toBe('venus');
		expect(months[11]?.ruler).toBe('mars');
	});

	it('returns null for an unknown Ascendant', () => {
		expect(profectionYear(birth, null, 30)).toBeNull();
	});

	it('rejects negative ages and other invalid input', () => {
		for (const age of [-1, 0.5, 201, NaN]) {
			expect(() => profectionYear(birth, 0, age)).toThrow(RangeError);
		}
		for (const rising of [-1, 12, 1.5, NaN]) {
			expect(() => profectionYear(birth, rising, 0)).toThrow(RangeError);
		}
		expect(() => profectionYear(NaN, 0, 0)).toThrow(RangeError);
	});
});
