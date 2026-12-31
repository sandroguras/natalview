/** Only navigation shortcuts are saved, never the chart, time, or method. */
export const TIMING_TOOLS = [
	'search',
	'dashboard',
	'bands',
	'tunnel',
	'wheel',
	'angles',
	'cycle',
	'months',
	'firdaria',
	'releasing'
] as const;
export type TimingTool = (typeof TIMING_TOOLS)[number];
const key = 'natalview.timing.shortcuts';

function readPins(storage: Pick<Storage, 'getItem'>): TimingTool[] {
	const data: unknown = JSON.parse(storage.getItem(key) ?? '[]');
	if (!Array.isArray(data)) return [];
	return [...new Set(data.filter((item: unknown): item is TimingTool => TIMING_TOOLS.some((name) => name === item)))];
}

export function savedPins(): TimingTool[] {
	try {
		return readPins(localStorage);
	} catch {
		return [];
	}
}

export function togglePin(pins: TimingTool[], tool: TimingTool): TimingTool[] {
	const next = pins.includes(tool) ? pins.filter((item) => item !== tool) : [...pins, tool];
	try {
		localStorage.setItem(key, JSON.stringify(next));
	} catch {
		/* Site storage can be disabled. Keep the changes for the open chart. */
	}
	return next;
}
