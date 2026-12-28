import { parseAdvanced } from '$lib/astro/advanced';
import { DEFAULT_SETTINGS, type AdvancedSettings, type ChartSettings } from '$lib/astro/types';

const KEY = 'natalview-advanced';

/** Only explicit edits change the preference. Opening a shared chart never overwrites it. */
export function saveAdvanced(value: AdvancedSettings | undefined): void {
	try {
		if (value) localStorage.setItem(KEY, JSON.stringify(value));
		else localStorage.removeItem(KEY);
	} catch {
		// The form still works in memory when storage is blocked.
	}
}

export function newChartSettings(): ChartSettings {
	try {
		const advanced = parseAdvanced(JSON.parse(globalThis.localStorage?.getItem(KEY) ?? 'null'));
		if (advanced) return { ...DEFAULT_SETTINGS, advanced };
	} catch {
		// No preference if storage is blocked or damaged.
	}
	return { ...DEFAULT_SETTINGS };
}
