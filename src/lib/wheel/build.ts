import { easeInOutSine, pointWindow, progress, TIMELINE } from './timeline';

export const blend = (a: number, b: number, t: number) => a + (b - a) * t;
export const phase = (t: number, start: number, dur: number) => easeInOutSine(progress(t, { start, dur }));
export const turn = (degrees: number) => ((degrees % 360 + 540) % 360) - 180;

// SVG rotation from twelve o'clock, in the same coordinates as the wheel.
export const bearing = ([x, y]: number[]) => Math.atan2(x - 500, 500 - y) * 180 / Math.PI;

export const cuspWindow = (k: number) => ({
	start: TIMELINE.CUSPS_START + (k % 3 ? 260 : 0) + k * 40,
	dur: TIMELINE.CUSPS_DUR
});

const approach = 24;
export const glyphRadius = 357;

export function pointFrame(t: number, index: number) {
	const w = pointWindow(index, false);
	return {
		opacity: phase(t, w.start, 500),
		spin: -approach * (1 - phase(t, w.start, w.dur))
	};
}

export type Destination = { index: number; angle: number };

// Pair nearby decorative marks and labels once, before animation starts.
export function pairMarks(angles: number[], targets: Destination[]) {
	const free = [...targets];
	return angles.map(angle => {
		if (!free.length) return undefined;
		const distance = (d: Destination) => Math.abs(turn(d.angle - approach - angle));
		const nearest = free.reduce((a, b) => distance(a) <= distance(b) ? a : b);
		free.splice(free.indexOf(nearest), 1);
		return nearest;
	});
}

/** Land on the glyph as it appears, then follow its last few degrees while fading out. */
export function flight(t: number, angle: number, radius: number, target?: Destination) {
	if (!target) return { angle, radius, p: 0, opacity: 1 - phase(t, 450, 1300) };
	const { start } = pointWindow(target.index, false);
	const p = phase(t, 100 + target.index * 90, start - 100 - target.index * 90);
	const frame = pointFrame(t, target.index);
	return {
		angle: angle + turn(target.angle - approach - angle) * p + approach + frame.spin,
		radius: blend(radius, glyphRadius, p),
		p, opacity: 1 - frame.opacity
	};
}

/** Match each spoke to a house in circular order, including when the rosette has turned many times. */
export function spoke(t: number, angle: number, i: number, count: number, houses: number[]) {
	const start = angle + i * 360 / count;
	const offset = Math.round((angle - (houses[0] ?? 0)) / 30);
	const k = ((offset + Math.round(i * 12 / count)) % 12 + 12) % 12;
	const end = houses[k] ?? start;
	// Houses are supplied clockwise, opposite to chart row order.
	const arrive = cuspWindow(11 - k).start;
	const p = phase(t, 0, arrive);
	return { angle: start + turn(end - start) * p, p, opacity: 1 - phase(t, arrive - 120, 450) };
}
