/**
 * How an aspect line looks on the wheel (1000 × 1000 units, shown at about 350–450 px). Like the charts people
 * know from Astro-Seek: the closer to exact, the thicker the line; the weakest, near the edge of the allowed orb,
 * dotted; and the aspect's glyph in the middle of the line.
 */
export interface AspectStroke {
	width: number;
	dotted: boolean;
}

/** By the orb as a share of that aspect's own limit (a sextile to a point allows 3°, Sun–Moon opposition 10°). */
const TIERS: { below: number; width: number }[] = [
	{ below: 0.2, width: 6 },
	{ below: 0.45, width: 4.2 },
	{ below: 0.7, width: 3 }
];
const WEAK: AspectStroke = { width: 2.6, dotted: true };

export function aspectStroke(orb: number, limit: number): AspectStroke {
	const share = limit > 0 ? orb / limit : 1;
	const tier = TIERS.find((t) => share < t.below);
	return tier ? { width: tier.width, dotted: false } : WEAK;
}

type Pt = [number, number];

/**
 * Where each line's glyph sits: the middle of the line, or a little along it when another glyph is already
 * there (oppositions all cross near the centre).
 */
export function glyphSpots(lines: { a: Pt; b: Pt }[], gap = 30): Pt[] {
	const placed: Pt[] = [];
	const along = [0.5, 0.4, 0.6, 0.32, 0.68, 0.25, 0.75];
	for (const { a, b } of lines) {
		const at = (t: number): Pt => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)];
		const free = along.map(at).find((p) => placed.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= gap));
		placed.push(free ?? at(0.5));
	}
	return placed;
}
