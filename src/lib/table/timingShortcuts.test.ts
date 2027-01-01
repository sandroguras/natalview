import { describe, expect, it } from 'vitest';
import { TIMING_TOOLS } from './timingPins';
import { TOOL_KEYS, toolIndex } from './timingShortcuts';

describe('timing tool navigation', () => {
	it('keeps unique digits even when the available tools change', () => {
		expect(
			TIMING_TOOLS.map((id) => TOOL_KEYS[id])
				.sort()
				.join('')
		).toBe('0123456789');
		expect(TOOL_KEYS.wheel).toBe('5');
		expect(TOOL_KEYS.releasing).toBe('0');
	});
	it('enters from the header and wraps at either end', () => {
		expect(toolIndex('ArrowDown', -1, 3)).toBe(0);
		expect(toolIndex('ArrowUp', -1, 3)).toBe(2);
		expect(toolIndex('ArrowDown', 2, 3)).toBe(0);
		expect(toolIndex('ArrowUp', 0, 3)).toBe(2);
		expect(toolIndex('End', 1, 3)).toBe(2);
		expect(toolIndex('Home', 2, 3)).toBe(0);
	});
	it('leaves native actions and empty lists alone', () => {
		for (const key of ['Tab', 'Escape', 'Enter', ' ', 'ArrowRight']) expect(toolIndex(key, 0, 2)).toBeNull();
		expect(toolIndex('ArrowUp', -1, 0)).toBeNull();
	});
});
