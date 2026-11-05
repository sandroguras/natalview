import { describe, expect, it } from 'vitest';
import { julianDayUT } from './julian';

describe('julianDayUT', () => {
	it('gives J2000.0 for 2000-01-01 12:00', () => expect(julianDayUT(2000, 1, 1, 12)).toBe(2451545));
	it('gives 2415020.5 for 1900-01-01 00:00', () => expect(julianDayUT(1900, 1, 1, 0)).toBe(2415020.5));
	it('handles fractional hours', () => expect(julianDayUT(2000, 1, 1, 18)).toBeCloseTo(2451545.25, 10));
});
