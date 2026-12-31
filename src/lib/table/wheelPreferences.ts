import { LAYERS, type Layer } from './wheelLayers';

/** Only the names of the rings that are on, never the chart, time or place. */
const key = 'natalview.timing.layers';

/** The rings to show, once each and always in the order of LAYERS. None when nothing usable is saved. */
export function readWheelLayers(): Layer[] {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
		return Array.isArray(saved) ? LAYERS.filter((layer) => saved.includes(layer)) : [];
	} catch {
		return [];
	}
}

/** Turning every ring off removes the entry. */
export function saveWheelLayers(layers: readonly Layer[]): void {
	const active = LAYERS.filter((layer) => layers.includes(layer));
	try {
		if (active.length) localStorage.setItem(key, JSON.stringify(active));
		else localStorage.removeItem(key);
	} catch {
		/* Site storage can be disabled. The rings still work for the open chart. */
	}
}
