import { describe, expect, it } from 'vitest';
import { formatDegMin, formatLon } from './format';

describe('formatLon', () => {
	it('truncates 29.99999° to 29°59′ of the same sign', () => expect(formatLon(29.99999)).toEqual({ sign: 0, deg: 29, min: 59 }));
	it('puts exactly 30° at 0°00′ of the next sign', () => expect(formatLon(30)).toEqual({ sign: 1, deg: 0, min: 0 }));
	it('wraps negative longitudes into Pisces', () => expect(formatLon(-0.5).sign).toBe(11));
	it('wraps 360° to Aries', () => expect(formatLon(360)).toEqual({ sign: 0, deg: 0, min: 0 }));
});

describe('formatDegMin', () => {
	it('formats degrees and arcminutes within the sign', () => expect(formatDegMin(72.4)).toBe("12°24'"));
	it('pads minutes', () => expect(formatDegMin(100.1)).toBe("10°06'"));
});
