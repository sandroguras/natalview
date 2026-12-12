// The ring of a chosen day's planets around the wheel, outside the angle degrees the wheel writes at its edge.
import type { NatalTarget, RingBody, SkyPoint } from '$lib/astro/transits';
import type { AspectType } from '$lib/astro/types';
import { polar, spreadLabels } from './geometry';

/** Radii in the wheel's 1000×1000 units (the angle degrees reach about r 527), and the glyphs' minimum spacing in degrees. */
export const RING = { inner: 532, outer: 592, glyph: 562, tickIn: 526, tickOut: 540, retro: 584, retroShift: 4.4, gap: 11 } as const;
/** The square of wheel units the wheel shows: from `x` to `x + size` both ways. */
export interface WheelView {
	x: number;
	size: number;
}
export const PLAIN_VIEW: WheelView = { x: 0, size: 1000 };
/**
 * With the sky ring the wheel shows more room around it (the natal wheel draws smaller). The room left outside the
 * ring's outer edge (592) is the same share of the picture as outside the plain wheel's rim (6 of 1000), so the
 * switch under the wheel sits the same distance below it either way: (99 − 92) / 1198 ≈ 6 / 1000.
 */
export const SKY_VIEW: WheelView = { x: -99, size: 1198 };
export const viewBox = (v: WheelView) => `${v.x} ${v.x} ${v.size} ${v.size}`;
export const SKY_VIEWBOX = viewBox(SKY_VIEW);
export const PLAIN_VIEWBOX = viewBox(PLAIN_VIEW);

export interface RingSpot {
	id: RingBody;
	/** The tick across the band's inner edge, at the exact longitude. */
	tick: [number[], number[]];
	glyph: number[];
	/** Where the small "R" goes, or null when the planet moves forward. */
	retro: number[] | null;
}

export function ringLayout(points: SkyPoint[], asc: number): RingSpot[] {
	const shown = spreadLabels(points.map((p) => p.lon), RING.gap);
	return points.map((p, i) => ({
		id: p.id,
		tick: [polar(p.lon, RING.tickIn, asc), polar(p.lon, RING.tickOut, asc)],
		glyph: polar(shown[i], RING.glyph, asc),
		retro: p.retrograde ? polar(shown[i] - RING.retroShift, RING.retro, asc) : null
	}));
}

/** Unfold the band from the natal rim. Keep the centre fixed at (500, 500)
 * and use the same framing for the SVG and the sparks canvas. */
export function skyFrame(amount: number) {
	const rim = 493;
	const x = SKY_VIEW.x * amount;
	const view = amount === 0 ? PLAIN_VIEW : amount === 1 ? SKY_VIEW : { x, size: 1000 - 2 * x };
	const inner = rim + (RING.inner - rim) * amount;
	const outer = rim + (RING.outer - rim) * amount;
	return { amount, view, inner, outer, scale: (inner + outer) / (2 * RING.glyph) };
}

/** A chosen day's sky around the wheel: its planets, the transit lit by a laser line, and how far its build has gone. */
export interface WheelSky {
	points: SkyPoint[];
	selected: { transit: RingBody; natal: NatalTarget; type: AspectType } | null;
	/** Milliseconds since the sky was turned on (the build plays over the first second or two); Infinity = built. */
	t: number;
}

/** A full circle as a path starting at the Ascendant and running counter-clockwise like the zodiac, so it can be traced. */
export function ringPath(r: number, asc: number): string {
	const a = polar(asc, r, asc);
	const b = polar(asc + 180, r, asc);
	const n = (x: number) => x.toFixed(1);
	return `M ${n(a[0])} ${n(a[1])} A ${r} ${r} 0 1 0 ${n(b[0])} ${n(b[1])} A ${r} ${r} 0 1 0 ${n(a[0])} ${n(a[1])}`;
}
