import { afterEach, describe, it, expect, vi } from 'vitest';
import { changeRails, readRails, visibleRails } from './timingRails';

describe('timing rail preferences', () => {
	afterEach(() => vi.unstubAllGlobals());
	it('opens both workspace rails on first visit but respects an explicit unpin', () => {
		const defaults = ['left', 'right'] as const;
		let value: string | null = null;
		vi.stubGlobal('localStorage', { getItem: () => value });
		expect(readRails('pinned', [...defaults])).toEqual(defaults);
		expect(readRails()).toEqual([]);
		value = '[]';
		expect(readRails('pinned', [...defaults])).toEqual([]);
		value = '["right"]';
		expect(readRails('pinned', [...defaults])).toEqual(['right']);
	});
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

describe('compact timing panels', () => {
	it('reserves room for the active panel and restores both when the labels fit', () => {
		const priority = ['right', 'left'] as const;
		expect(visibleRails([...priority], ['right', 'left'], 0)).toEqual([]);
		expect(visibleRails([...priority], ['right', 'left'], 1)).toEqual(priority);
		expect(visibleRails([...priority], ['left'], 1)).toEqual(['right']);
		expect(visibleRails([...priority], ['right'], 2)).toEqual(priority);
		expect(visibleRails([...priority], [], 2)).toEqual(['right']);
		expect(visibleRails([...priority], [], 3)).toEqual(priority);
	});
	it('remembers label choices separately from pin order', () => {
		const data = new Map<string, string>();
		vi.stubGlobal('localStorage', {
			getItem: (key: string) => data.get(key),
			setItem: (key: string, value: string) => data.set(key, value)
		});
		try {
			changeRails(['left'], 'right', true);
			changeRails([], 'left', true, 'compact');
			expect(readRails()).toEqual(['right', 'left']);
			expect(readRails('compact')).toEqual(['left']);
		} finally {
			vi.unstubAllGlobals();
		}
	});
});
