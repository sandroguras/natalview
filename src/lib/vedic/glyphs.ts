import { BODY_GLYPHS } from '$lib/astro/glyphs';
import type { GrahaId } from './types';

/** Text presentation, as the Western glyphs use, so no system draws an emoji. */
const VS = '︎';

/**
 * The grahas' glyphs for the Vedic table. The seven planets and Rahu (the north node) are the Western glyphs;
 * Ketu, the south node, has no Western entry, so it is added here rather than in the Western map.
 */
export const GRAHA_GLYPHS: Record<GrahaId, string> = {
	sun: BODY_GLYPHS.sun.glyph, moon: BODY_GLYPHS.moon.glyph, mars: BODY_GLYPHS.mars.glyph,
	mercury: BODY_GLYPHS.mercury.glyph, jupiter: BODY_GLYPHS.jupiter.glyph, venus: BODY_GLYPHS.venus.glyph,
	saturn: BODY_GLYPHS.saturn.glyph, rahu: BODY_GLYPHS.node.glyph, ketu: '☋' + VS
};
