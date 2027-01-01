import { afterEach, describe, expect, it, vi } from 'vitest';
import { paneRange, readSplit, saveSplit } from './timingSplit';

describe('timing workspace proportions', () => {
	afterEach(() => vi.unstubAllGlobals());
	it('preserves a readable second column and resets to the preferred ratio after widening', () => {
		expect(paneRange('width', 75, 820, 16)).toMatchObject({ min: 51, max: 62, value: 62 });
		expect(paneRange('width', 75, 1640, 16).value).toBe(75);
		expect(paneRange('width', 75, 1640, 32).value).toBe(62);
	});
	it('keeps both rows usable and allows reset at every size', () => {
		for (const size of [0, 1, 500, 800, 1200]) {
			const { min, max, initial } = paneRange('height', 70, size, 16);
			expect(min).toBeLessThanOrEqual(initial);
			expect(max).toBeGreaterThanOrEqual(initial);
			if (size >= 500) expect((Math.min(min, 100 - max) * size) / 100).toBeGreaterThanOrEqual(224);
		}
	});
	it('stores only independent percentages and rejects invalid saved values', () => {
		const data = new Map<string, string>();
		vi.stubGlobal('localStorage', {
			getItem: (k: string) => data.get(k),
			setItem: (k: string, v: string) => data.set(k, v)
		});
		saveSplit('height', 33);
		saveSplit('width', 74);
		expect(readSplit('width')).toBe(74);
		expect(readSplit('height')).toBe(33);
		for (const invalid of ['null', 'abc', '77', '49.5', '']) {
			data.set('natalview.timing.split.width', invalid);
			expect(readSplit('width')).toBe(60);
		}
	});
	it('also works without local storage', () => {
		vi.stubGlobal('localStorage', undefined);
		saveSplit('height', 65);
		expect(readSplit('height')).toBe(50);
	});
});
