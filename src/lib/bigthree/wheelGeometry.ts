import { cubicInOut } from 'svelte/easing';
import type { BigThree } from './bigThree';

/**
 * The Big three page's double zodiac (mockups/big-three.html): the Western band outside, the Vedic band inside,
 * turned back by the ayanamsa. Longitudes run counter-clockwise as in a chart; `rot` is the longitude shown on the
 * left (the rising sign once there is a result, Aries before).
 */
export const WHEEL = { C: 220, R: [208, 176, 168, 136] as const };

/** The build when a result appears: the wheel turns the rising to the left, then the three lines draw in. */
export const BIG_WHEEL_MS = { turn: 600, lineStart: 600, lineStagger: 220, line: 380 };

const rad = (deg: number) => (deg * Math.PI) / 180;

/** A point at a longitude and radius, with `rot` on the left. */
export function pointAt(lon: number, r: number, rot: number): [number, number] {
	const a = rad(180 + lon - rot);
	return [WHEEL.C + r * Math.cos(a), WHEEL.C - r * Math.sin(a)];
}

/** The longitude to put on the left: the Western rising when the time is known, otherwise Aries (0). */
export function rotationFor(b: BigThree | null): number {
	return b?.points.find((p) => p.id === 'asc')?.western.lon ?? 0;
}

/** The wheel's turn `t` ms into the build, from 0 to `target` the short way round. */
export function turnAt(target: number, t: number): number {
	const delta = ((((target + 180) % 360) + 360) % 360) - 180;
	if (t === Infinity) return delta;
	return delta * cubicInOut(Math.min(1, Math.max(0, t / BIG_WHEEL_MS.turn)));
}

/** How far point line `i` has drawn (0 to 1) `t` ms into the build. */
export function lineProgress(i: number, t: number): number {
	if (t === Infinity) return 1;
	const start = BIG_WHEEL_MS.lineStart + i * BIG_WHEEL_MS.lineStagger;
	return Math.min(1, Math.max(0, (t - start) / BIG_WHEEL_MS.line));
}

/** The whole build's length, for the page's clock. */
export const bigWheelTotal = (lines: number) => BIG_WHEEL_MS.lineStart + Math.max(0, lines - 1) * BIG_WHEEL_MS.lineStagger + BIG_WHEEL_MS.line;

/** A closed band segment from longitude `a` to `b` between radii `r1` (outer) and `r2` (inner). */
export function bandArc(a: number, b: number, r1: number, r2: number, rot: number): string {
	const f = (n: number) => n.toFixed(2);
	const [x1, y1] = pointAt(a, r1, rot);
	const [x2, y2] = pointAt(b, r1, rot);
	const [x3, y3] = pointAt(b, r2, rot);
	const [x4, y4] = pointAt(a, r2, rot);
	return `M${f(x1)} ${f(y1)} A${r1} ${r1} 0 0 0 ${f(x2)} ${f(y2)} L${f(x3)} ${f(y3)} A${r2} ${r2} 0 0 1 ${f(x4)} ${f(y4)}Z`;
}
