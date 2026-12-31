import { describe, it, expect, vi, afterEach } from 'vitest';
import { savedPins, togglePin } from './timingPins';

describe('timing shortcuts', () => {
	afterEach(() => vi.unstubAllGlobals());
	it('restores only recognized tools, once each, in pinned order', () => {
		const setItem = vi.fn();
		vi.stubGlobal('localStorage', { getItem: () => '["wheel",2,"cycle","wheel","bogus",null]', setItem });
		expect(savedPins()).toEqual(['wheel', 'cycle']);
		const updated = togglePin(savedPins(), 'wheel');
		expect(updated).toEqual(['cycle']);
		togglePin(updated, 'bands');
		expect(setItem.mock.lastCall?.[1]).toBe('["cycle","bands"]');
	});
	it('keeps working when storage is blocked or damaged', () => {
		vi.stubGlobal('localStorage', {
			getItem: () => '{',
			setItem: () => {
				throw new Error('blocked');
			}
		});
		expect(savedPins()).toEqual([]);
		expect(togglePin([], 'tunnel')).toEqual(['tunnel']);
	});
});
