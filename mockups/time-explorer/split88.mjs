const MIN = 30;
const MAX = 70;
const STEP = 3;

const DIRECTIONS = {
	x: { ArrowLeft: -1, ArrowRight: 1 },
	y: { ArrowUp: -1, ArrowDown: 1 }
};

/** New left (x) or top (y) share in percent, or null if the key is not handled. */
export function splitStep(axis, key, current) {
	if (axis !== 'x' && axis !== 'y') return null;
	if (key === 'Home') return MIN;
	if (key === 'End') return MAX;

	const keys = DIRECTIONS[axis];
	if (!Object.hasOwn(keys, key) || !Number.isFinite(current)) return null;
	return Math.min(MAX, Math.max(MIN, current + keys[key] * STEP));
}

/** Presets for 2, 3 or 4 panes: x is the left share, y is the top share. */
export function splitPresets(count) {
	if (![2, 3, 4].includes(count)) return [];

	const presets = [
		{ label: 'Equal', x: 50, y: 50 },
		{ label: 'Left wider', x: 67, y: 50 },
		{ label: 'Right wider', x: 33, y: 50 }
	];
	if (count > 2) {
		presets.push({ label: 'Top taller', x: 50, y: 67 }, { label: 'Bottom taller', x: 50, y: 33 });
	}
	return presets;
}
