import { LAYERS, type Layer } from './wheelLayers';

/** Only the names of the rings that are on, never the chart, time or place. The first one is the innermost. */
const key = 'natalview.timing.layers';

/** The known rings in the order given, once each. */
export function orderedLayers(values: readonly unknown[]): Layer[] {
	const known = values.flatMap((value) => LAYERS.find((layer) => layer === value) ?? []);
	return [...new Set(known)];
}

/** A ring turned on goes outside the others. One that is already on keeps its place. */
export function toggleLayer(layers: readonly Layer[], layer: Layer, on: boolean): Layer[] {
	return orderedLayers(on ? [...layers, layer] : layers.filter((value) => value !== layer));
}

/** Swaps a ring with its neighbour: -1 is inward, 1 is outward. Nothing changes at either end. */
export function moveLayer(layers: readonly Layer[], layer: Layer, step: -1 | 1): Layer[] {
	const next = orderedLayers(layers);
	const from = next.indexOf(layer);
	const to = from + step;
	if (from < 0 || to < 0 || to >= next.length) return next;
	[next[from], next[to]] = [next[to], next[from]];
	return next;
}

/** The rings to show, once each and in the saved order. None when nothing usable is saved. */
export function readWheelLayers(): Layer[] {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
		return Array.isArray(saved) ? orderedLayers(saved) : [];
	} catch {
		return [];
	}
}

/** Turning every ring off removes the entry. */
export function saveWheelLayers(layers: readonly Layer[]): void {
	const active = orderedLayers(layers);
	try {
		if (active.length) localStorage.setItem(key, JSON.stringify(active));
		else localStorage.removeItem(key);
	} catch {
		/* Site storage can be disabled. The rings still work for the open chart. */
	}
}
