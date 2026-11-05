/** Animation timings in milliseconds, taken from mockups/natal-chart.html. */
export const TIMELINE = {
	RINGS: 2000,
	CUSPS_START: 950,
	CUSPS_DUR: 800,
	PLANETS_START: 1550,
	PLANET_GAP: 118,
	PLANET_DUR: 950,
	ANGLE_DUR: 260,
	ASPECTS_GAP_MAX: 46,
	ASPECTS_SPREAD: 900,
	ASPECTS_DUR: 520,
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
