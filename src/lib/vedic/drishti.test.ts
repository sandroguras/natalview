import { describe, expect, it } from 'vitest';
import { findDrishti } from './drishti';

describe('findDrishti', () => {
	const found = findDrishti({ mars: 0, moon: 3, sun: 6, saturn: 9, jupiter: 0, rahu: 6 });
	const has = (from: string, to: string, count?: number) =>
		found.some((d) => d.from === from && d.to === to && (count === undefined || d.count === count));

	it('gives mars its 4th and 7th aspects', () => {
		expect(has('mars', 'moon', 4)).toBe(true);
		expect(has('mars', 'sun', 7)).toBe(true);
		expect(has('mars', 'rahu', 7)).toBe(true);
	});
	it('gives saturn its 3rd, 7th and 10th aspects only', () => {
		expect(has('saturn', 'jupiter', 4)).toBe(false);
		expect(has('saturn', 'moon', 7)).toBe(true);
		expect(has('saturn', 'sun', 10)).toBe(true);
		expect(has('saturn', 'mars', 4)).toBe(false);
	});
	it('gives jupiter the 7th', () => {
		expect(has('jupiter', 'sun', 7)).toBe(true);
	});
	it('never lets rahu or ketu aspect', () => {
		expect(found.some((d) => d.from === 'rahu' || d.from === 'ketu')).toBe(false);
	});
	it('skips grahas missing from the input', () => {
		expect(findDrishti({ mars: 0 })).toEqual([]);
	});
});
