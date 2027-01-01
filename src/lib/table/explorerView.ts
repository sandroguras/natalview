/**
 * How the Time Explorer's main window looks, carried to the timing and dashboard pages and back. It travels only in
 * window messages and in the history entry's page.state, never in an address or browser storage, and holds no chart
 * data or time. Without it the Explorer keeps its own defaults.
 */
export interface ExplorerView {
	/** Orbit, Tunnel, Side or Wheel. */
	mode: number;
	zoom: number;
	/** Degrees. */
	yaw: number;
	/** Degrees, any number of turns. */
	roll: number;
	/** Days shown. */
	span: number;
	/** The Sun to Pluto as 0 to 9, or -1 for all planets. */
	selected: number;
	showNatal: boolean;
	dark: boolean;
}

/** The limits of the Explorer's own controls. The spans are the values of its "Visible time span" list. */
const SPANS = [1 / 24, 1, 1.25, 7, 30, 90, 365, 730, 1826, 3652, 36525];
const MODES = 4;
const PLANETS = 10;
const ZOOM = [0.55, 2] as const;
const YAW = [0, 85] as const;

const clamp = (value: number, [min, max]: readonly [number, number]) => Math.min(max, Math.max(min, value));
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** A clean copy with the known fields only. Undefined when a field is missing or malformed. */
export function normalizeExplorerView(value: unknown): ExplorerView | undefined {
	if (typeof value !== 'object' || value === null) return undefined;
	const { mode, zoom, yaw, roll, span, selected, showNatal, dark } = value as Record<string, unknown>;
	if (!isNumber(mode) || !Number.isInteger(mode) || mode < 0 || mode >= MODES) return undefined;
	if (!isNumber(zoom) || !isNumber(yaw) || !isNumber(roll)) return undefined;
	if (!isNumber(span) || !SPANS.includes(span)) return undefined;
	if (!isNumber(selected) || !Number.isInteger(selected)) return undefined;
	if (typeof showNatal !== 'boolean' || typeof dark !== 'boolean') return undefined;
	return {
		mode,
		zoom: clamp(zoom, ZOOM),
		yaw: clamp(yaw, YAW),
		roll,
		span,
		// Only planets can stay selected: anything else opens with all of them.
		selected: selected >= 0 && selected < PLANETS ? selected : -1,
		showNatal,
		dark
	};
}

/**
 * The view held by a message or a page state, ready to spread into the next one. Empty when there is no valid view, so
 * the field is then absent rather than undefined.
 */
export function carryExplorerView(source: unknown): { explorerView?: ExplorerView } {
	if (typeof source !== 'object' || source === null || !('explorerView' in source)) return {};
	const explorerView = normalizeExplorerView(source.explorerView);
	return explorerView ? { explorerView } : {};
}
