import { afterEach, describe, it, expect, vi } from 'vitest';
import { changeRails, readRails } from './timingRails';

describe('timing rail preferences', () => {
	afterEach(() => vi.unstubAllGlobals());
	it('keeps the most recent side first without duplicates or unrelated stored data', () => {
		let stored = '["right",null,"left","left","other"]';
		vi.stubGlobal('localStorage', { getItem: () => stored, setItem: (_: string, data: string) => (stored = data) });
		expect(readRails()).toEqual(['right', 'left']);
		changeRails(readRails(), 'left', true);
		expect(readRails()).toEqual(['left', 'right']);
		changeRails(readRails(), 'right', false);
		expect(stored).toBe('["left"]');
	});
	it('still pins and unpins when storage is unavailable', () => {
		vi.stubGlobal('localStorage', undefined);
		expect(readRails()).toEqual([]);
		expect(changeRails([], 'right', true)).toEqual(['right']);
		expect(changeRails(['right'], 'right', false)).toEqual([]);
	});
});
