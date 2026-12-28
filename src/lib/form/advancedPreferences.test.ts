import { afterEach, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type AdvancedSettings } from '$lib/astro/types';
import { newChartSettings, saveAdvanced } from './advancedPreferences';

const custom: AdvancedSettings = { disabled: ['square'], orbs: { trine: 0 }, asteroids: ['juno'] };

afterEach(() => {
	vi.unstubAllGlobals();
});

it('remembers just the advanced choices until reset, without mutating the defaults', () => {
	const store = new Map<string, string>();
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => store.get(key),
		setItem: (key: string, value: string) => store.set(key, value),
		removeItem: (key: string) => store.delete(key)
	});
	saveAdvanced(custom);
	expect([...store.values()]).toEqual([JSON.stringify(custom)]);
	expect(newChartSettings().advanced).toEqual(custom);
	expect(DEFAULT_SETTINGS.advanced).toBeUndefined();
	saveAdvanced(undefined);
	expect(store.size).toBe(0);
	expect(newChartSettings()).toEqual(DEFAULT_SETTINGS);
});

it.each(['{', '{"asteroids":["sun"]}', '{"orbs":{"trine":45}}'])('ignores broken preferences (%s)', (raw) => {
	vi.stubGlobal('localStorage', { getItem: () => raw });
	expect(newChartSettings()).toEqual(DEFAULT_SETTINGS);
});

it('supports browsers with storage disabled', () => {
	const blocked = () => {
		throw new Error('Unavailable');
	};
	vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
	saveAdvanced(custom);
	saveAdvanced(undefined);
	expect(newChartSettings()).toEqual(DEFAULT_SETTINGS);
});
