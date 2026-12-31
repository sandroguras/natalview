import { norm360 } from '$lib/astro/format';
export const MOON_RADIUS = 44;
/** Approximate illuminated fraction from ecliptic longitude. Waxing is drawn on the right. */
export function moonDisc(moon: number, sun: number) {
	const elongation = norm360(moon - sun);
	const cos = Math.cos((elongation * Math.PI) / 180);
	const r = MOON_RADIUS;
	// The lit limb from top to bottom, then back along the terminator: inside the limb for a crescent, past the
	// centre for a gibbous Moon. Drawn waxing (lit on the right) and mirrored when waning.
	const lit = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${(r * Math.abs(cos)).toFixed(2)} ${r} 0 0 ${cos > 0 ? 0 : 1} 0 ${-r}Z`;
	return { waxing: elongation < 180, illuminated: (1 - cos) / 2, lit };
}
