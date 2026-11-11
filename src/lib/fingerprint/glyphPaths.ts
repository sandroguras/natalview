/**
 * The aspect glyphs as shapes, for pictures drawn where no symbol font exists (resvg on the server has no system
 * fonts). Each is one path in a 20 × 20 box centred on 0,0, meant to be stroked (about 1.8 units, round joins and
 * caps) and sized like the wheel's 22-unit text glyphs. Kept short: the widget copies these exact strings.
 */
export const ASPECT_GLYPH_PATHS: Record<'sextile' | 'square' | 'trine' | 'opposition', string> = {
	// ⚹ three strokes through the centre, 60° apart.
	sextile: 'M0-8V8M-6.9-4L6.9 4M-6.9 4L6.9-4',
	// □
	square: 'M-6.5-6.5h13v13h-13z',
	// △ point up, its centre of mass on 0,0.
	trine: 'M0-8L6.9 4H-6.9z',
	// ☍ two rings joined by a short bar, lower left to upper right.
	opposition: 'M-8 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M2-5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M-2.9 2.9L2.9-2.9'
};
