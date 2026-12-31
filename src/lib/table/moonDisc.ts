import { norm360 } from '$lib/astro/format';
export const MOON_RADIUS = 44;
/** Longitude determines the waxing side. The illuminated fraction determines the terminator. */
export function moonDisc(moon: number, sun: number, illuminated: number) {
	const elongation = norm360(moon - sun);
	const cos = 1 - 2 * illuminated;
	const r = MOON_RADIUS;
	// The lit limb from top to bottom, then back along the terminator: inside the limb for a crescent, past the
	// centre for a gibbous Moon. Drawn waxing (lit on the right) and mirrored when waning.
	const lit = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${(r * Math.abs(cos)).toFixed(2)} ${r} 0 0 ${cos > 0 ? 0 : 1} 0 ${-r}Z`;
	return { waxing: elongation < 180, illuminated, lit };
}
