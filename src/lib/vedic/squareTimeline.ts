import { clamp01, easeInOut, easeInOutSine, progress } from '$lib/wheel/timeline';
import type { TracePhase } from './squareLayout';

/**
 * The square charts' build, in ms: the wheel's machinery (one clock, laser inking, afterglows) at a shorter length.
 * The lines are inked, then each part (a North house, a South sign's cell) turns gold and flips over about its axis,
 * one after another in the flip order, landing with its number and its labels: about 5.6 s for the birth chart.
 * The navamsa runs the same timeline at D9_SCALE.
 */
export const SQUARE_TIMELINE = {
	TURN: 1600,
	LINES_START: 300,
	LINES_DUR: 1100,
	INK_START: 1100,
	INK_DUR: 1100,
	SHORT_DUR: 500,
	/** The gold faces fade in one after another, in the flip order. */
	GOLD_START: 1900,
	GOLD_GAP: 35,
	GOLD_DUR: 380,
	/** The first flip, after a short pause; a new one every FLIP_GAP. */
	FLIP_START: 2250,
	FLIP_GAP: 170,
	FLIP_DUR: 560,
	/** A part's number (or sign name) pops in this long before the part lands. */
	NUM_LEAD: 60,
	NUM_DUR: 380,
	CORNER_DUR: 350,
	/** A part's labels follow its landing by this much. */
	LABEL_DELAY: 70,
	LABEL_DUR: 520,
	/** The labels fade in over the first half of their move. */
	LABEL_FADE: 260,
	/** South's centre title, from the first flip. */
	TITLE_DUR: 600,
	END_PAD: 300,
	D9_SCALE: 0.55
} as const;

/** How a flipping part looks (the values the owner approved in the prototype). */
export const FLIP_LOOK = {
	/** The gold face's strength. */
	GOLD: 0.7,
	/** The back face, in the cusp gold, at this share of GOLD. */
	BACK: 0.32,
	/** The edge glint's strength at its brightest (edge on). */
	GLINT: 0.95,
	/** How far the eye is in front of the chart, in units of the square: the perspective. */
	DEPTH: 500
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
/** South's centre title. */
export const titleWindow = (scale = 1) => win(S.FLIP_START, S.TITLE_DUR, scale);

/** The old tint phase, kept until the component draws the tint with the lagna part's flip. */
export const markWindow = (scale = 1) => win(2100, 500, scale);

/** Part `i` of the flip order: its gold face fading in. */
export const goldWindow = (i: number, scale = 1) => win(S.GOLD_START + i * S.GOLD_GAP, S.GOLD_DUR, scale);
/** Part `i` of the flip order: its turn over. */
export const flipWindow = (i: number, scale = 1) => win(S.FLIP_START + i * S.FLIP_GAP, S.FLIP_DUR, scale);
const landing = (i: number) => S.FLIP_START + i * S.FLIP_GAP + S.FLIP_DUR;
/** Part `i`: its number (North) or sign name (South), as it lands. */
export const numberWindow = (i: number, scale = 1) => win(landing(i) - S.NUM_LEAD, S.NUM_DUR, scale);
/** South's corner stroke in the first sign's cell, part `i`, drawn as it lands. */
export const cornerWindow = (i: number, scale = 1) => win(landing(i) - S.NUM_LEAD, S.CORNER_DUR, scale);
/** Part `i`: its labels' move outward. */
export const labelWindow = (i: number, scale = 1) => win(landing(i) + S.LABEL_DELAY, S.LABEL_DUR, scale);
/** Part `i`: its labels' fade in. */
export const labelFadeWindow = (i: number, scale = 1) => win(landing(i) + S.LABEL_DELAY, S.LABEL_FADE, scale);

export function traceWindow(phase: TracePhase, scale = 1): Window {
	return phase === 'lines' ? linesWindow(scale) : phase === 'ink' ? inkWindow(scale) : shortWindow(scale);
}

/** The whole build: the last part's labels, then a short rest. Both styles last the same. */
export function squareTotal(scale = 1): number {
	const last = labelWindow(11, scale);
	return last.start + last.dur + S.END_PAD * scale;
}

/** One part of the flip at one moment. */
export interface FlipState {
	/** How far it has turned: 0 to pi. */
	theta: number;
	/** Between its start and its landing. */
	turning: boolean;
	/** The gold front faces the viewer (the first half of the turn), else the back. */
	front: boolean;
	/** The face's opacity (gold front or dark back); 0 when there is no face to draw. */
	face: number;
	/** The face's outline in laser light while it turns: brightest edge on. */
	glint: number;
	/** The laser along its axis while it turns: brightest edge on. */
	axis: number;
	/** The lagna's tint, revealed over the second half of the turn: 1 once landed. */
	tint: number;
}

/** Part `i` of the flip order at time `t` (Infinity: landed long ago). */
export function flipState(t: number, i: number, scale = 1): FlipState {
	const gold = easeInOutSine(progress(t, goldWindow(i, scale)));
	const p = progress(t, flipWindow(i, scale));
	const theta = Math.PI * easeInOut(p);
	const c = Math.abs(Math.cos(theta));
	const turning = p > 0 && p < 1;
	const front = theta < Math.PI / 2;
	const back = front ? 0 : clamp01((theta - Math.PI / 2) / (Math.PI / 2));
	const face = front ? FLIP_LOOK.GOLD * gold * (0.72 + 0.28 * c) : p >= 1 ? 0 : FLIP_LOOK.GOLD * FLIP_LOOK.BACK * (1 - back);
	return {
		theta,
		turning,
		front,
		face,
		glint: turning ? (1 - c) * (1 - c) * FLIP_LOOK.GLINT : 0,
		axis: turning ? Math.sin(theta) : 0,
		tint: back
	};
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
