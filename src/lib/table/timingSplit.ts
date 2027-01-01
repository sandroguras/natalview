export type Axis = 'width' | 'height';
const defaults = { width: 60, height: 50 };
const bounds = { width: [45, 75], height: [30, 70] } as const;
const key = (axis: Axis) => 'natalview.timing.split.' + axis;

/** Percentages refer to the usable span after subtracting the divider. */
export function paneRange(axis: Axis, preferred: number, span: number, rem: number) {
	const initial = defaults[axis];
	const [low, high] = bounds[axis];
	// Reserve space for the main plot and the narrowest usable secondary chart.
	const [before, after] = axis === 'width' ? [26, 19] : [14, 14];
	const percent = span > 0 && rem > 0 ? (100 * rem) / span : 0;
	const min = Math.min(initial, Math.max(low, Math.ceil(before * percent)));
	const max = Math.max(initial, Math.min(high, Math.floor(100 - after * percent)));
	return { axis, preferred, initial, min, max, span, value: Math.min(max, Math.max(min, preferred)) };
}

export function readSplit(axis: Axis): number {
	try {
		const raw = localStorage.getItem(key(axis));
		const [low, high] = bounds[axis];
		if (raw && /^\d{2}$/.test(raw) && +raw >= low && +raw <= high) return +raw;
	} catch {
		/* Storage may be disabled. */
	}
	return defaults[axis];
}

export function saveSplit(axis: Axis, value: number) {
	try {
		localStorage.setItem(key(axis), String(value));
	} catch {
		/* In-memory proportions still work. */
	}
}
