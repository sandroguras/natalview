import { clamp01 } from '$lib/wheel/timeline';
import type { TracePhase } from './squareLayout';

/**
 * The square charts' build, in ms: the wheel's machinery (one clock, laser inking, afterglows) at a shorter length,
 * about 4.6 s for the birth chart. The navamsa runs the same timeline at D9_SCALE.
 */
export const SQUARE_TIMELINE = {
	TURN: 1600,
	LINES_START: 300,
	LINES_DUR: 1100,
	INK_START: 1100,
	INK_DUR: 1100,
	SHORT_DUR: 500,
	MARK_START: 2100,
	MARK_DUR: 500,
	CORNER_DUR: 350,
	HOUSES_START: 2300,
	HOUSE_GAP: 110,
	NUM_DUR: 380,
	LABEL_DELAY: 120,
	LABEL_DUR: 700,
	/** The labels fade in over the first part of their window, while they keep moving out. */
	LABEL_FADE: 500,
	END_PAD: 300,
	D9_SCALE: 0.55
} as const;

export interface Window {
	start: number;
	dur: number;
}

const S = SQUARE_TIMELINE;
const win = (start: number, dur: number, scale: number): Window => ({ start: start * scale, dur: dur * scale });

/** The inner diamond (North) or the centre ornament (South) turning into place, and brightening. */
export const turnWindow = (scale = 1) => win(0, S.TURN, scale);
/** North's diagonals, South's long grid lines. */
export const linesWindow = (scale = 1) => win(S.LINES_START, S.LINES_DUR, scale);
/** North's diamond inked, and the sweep along the frame (both styles). */
export const inkWindow = (scale = 1) => win(S.INK_START, S.INK_DUR, scale);
/** South's short grid lines. */
export const shortWindow = (scale = 1) => win(S.INK_START, S.SHORT_DUR, scale);
/** South's centre ornament fading out, as the wheel's rose before the aspects. */
export const ornamentFadeWindow = (scale = 1) => win(S.INK_START, S.SHORT_DUR, scale);
/** The tint of house 1 (or the first sign), and South's centre title. */
export const markWindow = (scale = 1) => win(S.MARK_START, S.MARK_DUR, scale);
/** South's corner stroke in the first sign's cell. */
export const cornerWindow = (scale = 1) => win(S.MARK_START, S.CORNER_DUR, scale);
/** House `k` (North, in house order) or sign `k` (South): its number or name. */
export const numberWindow = (k: number, scale = 1) => win(S.HOUSES_START + k * S.HOUSE_GAP, S.NUM_DUR, scale);
/** The labels of house or sign `k`: their move outward. */
export const labelWindow = (k: number, scale = 1) => win(S.HOUSES_START + S.LABEL_DELAY + k * S.HOUSE_GAP, S.LABEL_DUR, scale);
/** The labels of house or sign `k`: their fade in. */
export const labelFadeWindow = (k: number, scale = 1) => win(S.HOUSES_START + S.LABEL_DELAY + k * S.HOUSE_GAP, S.LABEL_FADE, scale);

export function traceWindow(phase: TracePhase, scale = 1): Window {
	return phase === 'lines' ? linesWindow(scale) : phase === 'ink' ? inkWindow(scale) : shortWindow(scale);
}

/** The whole build: the last house's labels, then a short rest. Both styles last the same. */
export function squareTotal(scale = 1): number {
	const last = labelWindow(11, scale);
	return last.start + last.dur + S.END_PAD * scale;
}

/**
 * Where the turning shape starts when a chart is cast, given its idle angle: the same look (a diamond repeats every
 * 90 degrees) and a gentle forward turn of 30 to 120 degrees that lands on 0.
 */
export function turnFrom(idleDeg: number): number {
	const m90 = ((idleDeg % 90) + 90) % 90;
	const ahead = 90 - m90;
	return -ahead - (ahead < 30 ? 90 : 0);
}

/** The point at share `p` (0 to 1) of a polyline's length: where the laser tip is. */
export function pointAlong(points: [number, number][], p: number): [number, number] {
	const lengths = points.slice(1).map((b, i) => Math.hypot(b[0] - points[i][0], b[1] - points[i][1]));
	const total = lengths.reduce((s, l) => s + l, 0);
	let left = clamp01(p) * total;
	for (let i = 0; i < lengths.length; i++) {
		if (left <= lengths[i] || i === lengths.length - 1) {
			const f = lengths[i] ? Math.min(1, left / lengths[i]) : 1;
			const [ax, ay] = points[i];
			const [bx, by] = points[i + 1];
			return [ax + (bx - ax) * f, ay + (by - ay) * f];
		}
		left -= lengths[i];
	}
	return points[points.length - 1];
}

/** The middle of the chart, where the labels come from. */
const CENTRE: [number, number] = [150, 150];
/** How far out from the centre a label block starts: 70% of the way to its place. */
const LABEL_FROM = 0.7;

/**
 * How far a label block still is from its place, as a translation, at eased progress `e`: it starts 70% of the way
 * out from the centre and arrives at `target` when `e` is 1.
 */
export function labelOffset(target: [number, number], e: number): [number, number] {
	const back = (1 - LABEL_FROM) * (1 - e);
	return [(CENTRE[0] - target[0]) * back, (CENTRE[1] - target[1]) * back];
}
