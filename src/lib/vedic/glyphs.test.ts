import { describe, expect, it } from 'vitest';
import { BODY_GLYPHS } from '$lib/astro/glyphs';
import { GRAHA_GLYPHS } from './glyphs';
import { GRAHA_ORDER } from './types';

describe('GRAHA_GLYPHS', () => {
	it('has a distinct glyph for every graha', () => {
		expect(GRAHA_ORDER.every((id) => GRAHA_GLYPHS[id])).toBe(true);
		expect(new Set(GRAHA_ORDER.map((id) => GRAHA_GLYPHS[id])).size).toBe(9);
	});
	it('uses the Western glyphs where they exist, and the descending node for Ketu', () => {
		expect(GRAHA_GLYPHS.saturn).toBe(BODY_GLYPHS.saturn.glyph);
		expect(GRAHA_GLYPHS.rahu).toBe(BODY_GLYPHS.node.glyph);
		expect(GRAHA_GLYPHS.ketu.startsWith('☋')).toBe(true);
	});
});
