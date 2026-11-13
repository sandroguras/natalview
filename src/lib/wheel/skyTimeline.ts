// How the sky ring builds when the visitor turns the sky on (tuned on mockups/transits-ring-prototype.html): a laser
// traces the ring from the Ascendant round the zodiac, each planet arrives once the laser has passed it, then the lit
// transit's laser line is drawn to its natal point.
import { easeInOutSine } from './timeline';

// PROVISIONAL: the prototype's starting values, until the owner picks theirs.
export const SKY_BUILD = {
	/** 'laser': each glyph starts when the tracing laser passes it; 'stagger': one after another from the Ascendant. */
	glyphs: 'laser' as 'laser' | 'stagger',
	bandMs: 1100,
	glyphStartMs: 250,
	glyphStaggerMs: 70,
	glyphMs: 450,
	/** How much further out a glyph starts, in wheel units. */
	glyphLift: 24,
	laserDelayMs: 1250,
	laserMs: 550,
	haloMs: 400
};

const clamp = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
const ease = (x: number) => easeInOutSine(clamp(x));

/** The moment (0..1 of bandMs) the eased tracing laser reaches fraction `p` of the circle. */
function laserReaches(p: number): number {
	let lo = 0;
	let hi = 1;
	for (let k = 0; k < 30; k++) {
		const m = (lo + hi) / 2;
		if (ease(m) < p) lo = m;
		else hi = m;
	}
	return hi;
}

/** When each glyph starts, given how far round the zodiac from the Ascendant it sits (0..1). */
function glyphStarts(fractions: number[]): number[] {
	if (SKY_BUILD.glyphs === 'laser') return fractions.map((q) => SKY_BUILD.bandMs * laserReaches(q));
	const order = fractions.map((q, i) => [q, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
	return fractions.map((_, i) => SKY_BUILD.glyphStartMs + order.indexOf(i) * SKY_BUILD.glyphStaggerMs);
}

/** The whole build, in ms. */
export function skyBuildTotal(fractions: number[]): number {
	const lastGlyph = Math.max(0, ...glyphStarts(fractions)) + SKY_BUILD.glyphMs;
	const laserEnd = SKY_BUILD.laserDelayMs + SKY_BUILD.laserMs;
	return Math.max(SKY_BUILD.bandMs, lastGlyph, laserEnd + SKY_BUILD.haloMs);
}

export interface SkyBuildFrame {
	/** How much of the ring the tracing laser has drawn. */
	band: number;
	/** Each glyph's arrival, in the order of `fractions`. */
	glyphs: number[];
	/** How much of the lit transit's laser line is drawn. */
	laser: number;
	/** The halos on the two glyphs it joins. */
	halo: number;
}

/** The ring's state `t` ms after the sky was turned on; `fractions` = each planet's distance round from the Ascendant (0..1). */
export function skyBuildFrame(t: number, fractions: number[]): SkyBuildFrame {
	const starts = glyphStarts(fractions);
	return {
		band: ease(t / SKY_BUILD.bandMs),
		glyphs: starts.map((s) => ease((t - s) / SKY_BUILD.glyphMs)),
		laser: ease((t - SKY_BUILD.laserDelayMs) / SKY_BUILD.laserMs),
		halo: ease((t - SKY_BUILD.laserDelayMs - SKY_BUILD.laserMs * 0.7) / SKY_BUILD.haloMs)
	};
}
