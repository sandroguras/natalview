import { afterEach, describe, expect, it, vi } from 'vitest';
import { APPEARANCES, readAppearance, saveAppearance, type WheelAppearance } from './wheelAppearance';

const KEY = 'natalview.timing.appearance';

function stubStorage(initial?: string): Map<string, string> {
	const data = new Map<string, string>();
	if (initial !== undefined) data.set(KEY, initial);
	vi.stubGlobal('localStorage', {
		getItem: (name: string) => data.get(name) ?? null,
		setItem: (name: string, value: string) => data.set(name, value),
		removeItem: (name: string) => data.delete(name)
	});
	return data;
}

describe('wheel appearance preference', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('starts classic', () => {
		stubStorage();
		expect(readAppearance()).toBe('classic');
	});

	it.each(APPEARANCES)('restores a saved look: %s', (value) => {
		stubStorage();
		saveAppearance(value);
		expect(readAppearance()).toBe(value);
	});

	it('saves only the name, and nothing for the classic look', () => {
		const data = stubStorage();
		saveAppearance('contrast');
		expect([...data]).toEqual([[KEY, 'contrast']]);
		saveAppearance('classic');
		expect(data.size).toBe(0);
	});

	it('never saves an unknown value', () => {
		const data = stubStorage('luminous');
		saveAppearance('1990-01-01' as WheelAppearance);
		expect(data.size).toBe(0);
	});

	it.each(['', 'null', '"luminous"', 'Luminous', '{}', 'toString'])('ignores damaged data: %s', (raw) => {
		stubStorage(raw);
		expect(readAppearance()).toBe('classic');
	});

	it('keeps working when storage is blocked or missing', () => {
		const blocked = () => {
			throw new Error('blocked');
		};
		for (const storage of [{ getItem: blocked, setItem: blocked, removeItem: blocked }, undefined]) {
			vi.stubGlobal('localStorage', storage);
			expect(readAppearance()).toBe('classic');
			for (const value of APPEARANCES) expect(() => saveAppearance(value)).not.toThrow();
		}
	});
});
