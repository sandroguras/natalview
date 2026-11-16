import { describe, expect, it } from 'vitest';
import type { BigThree } from './bigThree';
import { BIG_WHEEL_MS, bandArc, lineProgress, pointAt, rotationFor, turnAt, WHEEL } from './wheelGeometry';

const place = (lon: number) => ({ lon, signs: [Math.floor(lon / 30)] });
const b = (asc: number | null): BigThree => ({
	timeKnown: asc !== null,
	ayanamsa: 23.8,
	points: [
		{ id: 'sun', western: place(130), vedic: place(106.2), shift: 'moves' },
		{ id: 'moon', western: place(72.7), vedic: place(48.9), shift: 'moves' },
		...(asc === null ? [] : [{ id: 'asc' as const, western: place(asc), vedic: place(asc - 23.8), shift: 'moves' as const }])
	]
});

describe('wheel geometry', () => {
	it('starts with Aries on the left', () => {
		expect(rotationFor(null)).toBe(0);
		expect(rotationFor(b(null))).toBe(0);
		const [x, y] = pointAt(0, 100, 0);
		expect(x).toBeCloseTo(WHEEL.C - 100);
		expect(y).toBeCloseTo(WHEEL.C);
	});

	it('turns the rising sign to the left', () => {
		const r = rotationFor(b(211.56));
		const [x, y] = pointAt(211.56, 100, r);
		expect(x).toBeCloseTo(WHEEL.C - 100);
		expect(y).toBeCloseTo(WHEEL.C);
	});

	it('takes the short way round', () => {
		// From 0 to a rising at 350°: ten degrees back, not 350 forward.
		expect(turnAt(350, BIG_WHEEL_MS.turn)).toBeCloseTo(-10);
		expect(turnAt(350, 0)).toBeCloseTo(0);
		expect(turnAt(350, Infinity)).toBeCloseTo(-10);
	});

	it('draws each point line after the turn, one after another', () => {
		expect(lineProgress(0, 0)).toBe(0);
		expect(lineProgress(0, BIG_WHEEL_MS.lineStart + BIG_WHEEL_MS.line)).toBe(1);
		expect(lineProgress(1, BIG_WHEEL_MS.lineStart + BIG_WHEEL_MS.line)).toBeLessThan(1);
		expect(lineProgress(2, Infinity)).toBe(1);
	});

	it('closes a band segment', () => {
		const d = bandArc(0, 30, 208, 176, 0);
		expect(d.startsWith('M')).toBe(true);
		expect(d.endsWith('Z')).toBe(true);
	});
});
