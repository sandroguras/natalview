/** Animation timings in milliseconds: an unhurried build, lines traced by a laser, about 7 s in all. */
export const TIMELINE = {
	RINGS: 3000,
	CUSPS_START: 1300,
	CUSPS_DUR: 1100,
	PLANETS_START: 2300,
	PLANET_GAP: 150,
	PLANET_DUR: 1300,
	ANGLE_DUR: 500,
	ASPECTS_GAP_MAX: 70,
	ASPECTS_SPREAD: 1400,
	ASPECTS_DUR: 700,
	/** How long a freshly traced line keeps glowing after the laser leaves it. */
	AFTERGLOW: 900,
	END_PAD: 300
} as const;

const NON_ANGLE_MAX = 15;

/** Window for the point at `index` in row order. ASC and MC (`isAngle`) land together after the last planet. */
export function pointWindow(index: number, isAngle: boolean): { start: number; dur: number } {
	if (isAngle) return { start: TIMELINE.PLANETS_START + NON_ANGLE_MAX * TIMELINE.PLANET_GAP, dur: TIMELINE.ANGLE_DUR };
	return { start: TIMELINE.PLANETS_START + index * TIMELINE.PLANET_GAP, dur: TIMELINE.PLANET_DUR };
}

const aspectsStart = (pointCount: number) =>
	TIMELINE.PLANETS_START + Math.min(pointCount, NON_ANGLE_MAX) * TIMELINE.PLANET_GAP + 100;
const aspectGap = (n: number) => (n > 0 ? Math.min(TIMELINE.ASPECTS_GAP_MAX, TIMELINE.ASPECTS_SPREAD / n) : 0);

export function aspectWindow(k: number, aspectCount: number, pointCount: number): { start: number; dur: number } {
	return { start: aspectsStart(pointCount) + k * aspectGap(aspectCount), dur: TIMELINE.ASPECTS_DUR };
}

export function totalDuration(pointCount: number, aspectCount: number): number {
	const last = aspectCount > 0 ? aspectWindow(aspectCount - 1, aspectCount, pointCount) : { start: aspectsStart(pointCount), dur: 0 };
	return Math.max(last.start + last.dur, TIMELINE.RINGS + 200) + TIMELINE.END_PAD;
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const progress = (t: number, w: { start: number; dur: number }) => (t === Infinity ? 1 : clamp01((t - w.start) / w.dur));
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3.2);
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOutBack = (x: number) => 1 + 2.05 * Math.pow(x - 1, 3) + 1.05 * Math.pow(x - 1, 2);
export const easeInOutSine = (x: number) => 0.5 - Math.cos(Math.PI * x) / 2;
export const easeOutQuint = (x: number) => 1 - Math.pow(1 - x, 5);

/** Glow left on a line by the laser: 1 the moment it is finished, fading to 0 over AFTERGLOW ms. */
export function afterglow(t: number, w: { start: number; dur: number }): number {
	if (t === Infinity) return 0;
	const since = t - (w.start + w.dur);
	if (since < 0 || since >= TIMELINE.AFTERGLOW) return 0;
	return 1 - since / TIMELINE.AFTERGLOW;
}

/**
 * The table builds on its own clock, started when it scrolls into view, so it is never missed.
 * Maps "ms since the table became visible" onto the shared timeline so the first row appears after ~0.3 s.
 */
export function tableClock(msSinceSeen: number): number {
	if (msSinceSeen === Infinity) return Infinity;
	return msSinceSeen + TIMELINE.PLANETS_START - 300;
}

/**
 * Aspect-line opacity on the wheel: at rest, and while a planet is hovered (its lines lit, the others dimmed).
 * The exported picture always shows the rest value, whatever is hovered when it is captured.
 */
export const ASPECT_LINE_OPACITY = { rest: 0.85, lit: 1, dimmed: 0.16 } as const;
