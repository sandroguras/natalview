import { afterEach, describe, expect, it, vi } from 'vitest';
import { LAYERS, type Layer } from './wheelLayers';
import { moveLayer, readWheelLayers, saveWheelLayers, toggleLayer } from './wheelPreferences';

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

	it('restores only known rings, once each, in the saved order', () => {
		stubStorage('["tarot",2,"gates","tarot","bogus",null,["vedic"]]');
		expect(readWheelLayers()).toEqual(['tarot', 'gates']);
	});

	it('saves only known ring names, once each, in the chosen order', () => {
		const data = stubStorage();
		const layers = ['vedic', 'gates', 'vedic', '1990-01-01'] as Layer[];
		saveWheelLayers(layers);
		expect([...data]).toEqual([[KEY, '["vedic","gates"]']]);
		expect(layers).toEqual(['vedic', 'gates', 'vedic', '1990-01-01']);
	});

	it('restores a rearranged set as it was left', () => {
		stubStorage();
		saveWheelLayers(moveLayer(['gates', 'hebrew', 'tarot'], 'tarot', -1));
		expect(readWheelLayers()).toEqual(['gates', 'tarot', 'hebrew']);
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

describe('wheel ring order', () => {
	const layers: readonly Layer[] = ['tarot', 'gates', 'vedic'];

	it('adds a ring outside the others and keeps the rest in place when one goes', () => {
		expect(toggleLayer(layers, 'chinese', true)).toEqual(['tarot', 'gates', 'vedic', 'chinese']);
		expect(toggleLayer(layers, 'gates', false)).toEqual(['tarot', 'vedic']);
		expect(toggleLayer(layers, 'hebrew', false)).toEqual(['tarot', 'gates', 'vedic']);
	});

	it('leaves a ring that is already on where it was', () => {
		expect(toggleLayer(layers, 'tarot', true)).toEqual(['tarot', 'gates', 'vedic']);
	});

	it('moves a ring one place inward or outward', () => {
		expect(moveLayer(layers, 'vedic', -1)).toEqual(['tarot', 'vedic', 'gates']);
		expect(moveLayer(layers, 'tarot', 1)).toEqual(['gates', 'tarot', 'vedic']);
		expect(layers).toEqual(['tarot', 'gates', 'vedic']);
	});

	it('changes nothing at either end or for a ring that is off', () => {
		expect(moveLayer(layers, 'tarot', -1)).toEqual(['tarot', 'gates', 'vedic']);
		expect(moveLayer(layers, 'vedic', 1)).toEqual(['tarot', 'gates', 'vedic']);
		expect(moveLayer(layers, 'hebrew', 1)).toEqual(['tarot', 'gates', 'vedic']);
		expect(moveLayer(layers, 'hebrew', -1)).toEqual(['tarot', 'gates', 'vedic']);
	});
});
