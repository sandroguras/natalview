import { afterEach, describe, expect, it, vi } from 'vitest';
import { LAYERS, type Layer } from './wheelLayers';
import { readWheelLayers, saveWheelLayers } from './wheelPreferences';

const KEY = 'natalview.timing.layers';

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

describe('wheel ring preferences', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('starts with no rings and restores every saved one', () => {
		stubStorage();
		expect(readWheelLayers()).toEqual([]);
		saveWheelLayers(LAYERS);
		expect(readWheelLayers()).toEqual([...LAYERS]);
	});

	it('restores only known rings, once each, in the fixed order', () => {
		stubStorage('["tarot",2,"gates","tarot","bogus",null,["vedic"]]');
		expect(readWheelLayers()).toEqual(['gates', 'tarot']);
	});

	it('saves only known ring names, once each, in the fixed order', () => {
		const data = stubStorage();
		const layers = ['vedic', 'gates', 'vedic', '1990-01-01'] as Layer[];
		saveWheelLayers(layers);
		expect([...data]).toEqual([[KEY, '["gates","vedic"]']]);
		expect(layers).toEqual(['vedic', 'gates', 'vedic', '1990-01-01']);
	});

	it('removes the entry when every ring is off', () => {
		const data = stubStorage('["hebrew"]');
		saveWheelLayers([]);
		expect(data.size).toBe(0);
		expect(readWheelLayers()).toEqual([]);
	});

	it.each(['{', 'null', '"gates"', '{"gates":true}', '7', ''])('ignores damaged data: %s', (raw) => {
		stubStorage(raw);
		expect(readWheelLayers()).toEqual([]);
	});

	it('keeps working when storage is blocked or missing', () => {
		const blocked = () => {
			throw new Error('blocked');
		};
		for (const storage of [{ getItem: blocked, setItem: blocked, removeItem: blocked }, undefined]) {
			vi.stubGlobal('localStorage', storage);
			expect(readWheelLayers()).toEqual([]);
			expect(() => saveWheelLayers(['gates'])).not.toThrow();
			expect(() => saveWheelLayers([])).not.toThrow();
		}
	});
});
