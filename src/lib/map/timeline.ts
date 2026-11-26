import type { LineId } from './places';

/**
 * The map's build, on the wheel's clock (src/lib/wheel/timeline.ts): each line traced by a laser in the wheel's
 * aspect time, an afterglow as long as the wheel's, the table's rows landing while the lines draw.
 */
export const T = {
	/** When the first line starts. */
	LINE_START: 150,
	LINE_DUR: 700,
	AFTERGLOW: 900,
	LABEL_FADE: 400,
	/** A star's ignition (the wheel's glint). */
	STAR_LIFE: 1100,
	/** After a flight into a city: its lines re-drawn a beat apart, its area lit (OUTLINE_DUR paces the dotted lines). */
	RETRACE_DUR: 700,
	RETRACE_GAP: 140,
	OUTLINE_DUR: 900
} as const;
/** Straight lines (MC, IC) first, a beat apart; the curved ones (AS, DS) a moment later, the same way. */
export const GROUPS = { STAGGER: 90, CURVES_AFTER: 380 } as const;

export interface LineSchedule {
	starts: Map<LineId, number>;
	/** When the last line is drawn. */
	end: number;
}

export function lineSchedule(keys: LineId[]): LineSchedule {
	const straight = keys.filter((k) => /-(mc|ic)$/.test(k));
	const curved = keys.filter((k) => !/-(mc|ic)$/.test(k));
	const starts = new Map<LineId, number>();
	straight.forEach((k, i) => starts.set(k, T.LINE_START + i * GROUPS.STAGGER));
	const c0 = T.LINE_START + (straight.length ? GROUPS.CURVES_AFTER : 0);
	curved.forEach((k, i) => starts.set(k, c0 + i * GROUPS.STAGGER));
	return { starts, end: keys.length ? Math.max(...starts.values()) + T.LINE_DUR : T.LINE_START };
}

/** The table's rows, timed to land between the first line and just before the last one ends. */
export function rowTimes(rows: number, end: number): number[] {
	const gap = rows > 1 ? (end - T.LINE_START - 300) / (rows - 1) : 0;
	return Array.from({ length: rows }, (_, i) => Math.round(T.LINE_START + i * Math.max(0, gap)));
}
