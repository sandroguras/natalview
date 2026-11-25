import { describe, expect, it } from 'vitest';
import { LINE_KINDS, MAP_PLANETS } from '$lib/astro/lines';
import { LOCALES } from '$lib/i18n/locales';
import { loadLineTexts } from './lineTexts';

describe('what each line brings', () => {
	const keys = MAP_PLANETS.flatMap((p) => LINE_KINDS.map((k) => `${p}-${k}`)).sort();
	for (const locale of LOCALES) {
		it(`${locale}: all 40 lines, short, no long dashes`, async () => {
			const texts = await loadLineTexts(locale);
			expect(Object.keys(texts).sort()).toEqual(keys);
			if (locale !== 'en') expect(texts).not.toEqual(await loadLineTexts('en'));
			for (const t of Object.values(texts)) {
				expect(t.trim().length).toBeGreaterThan(3);
				expect(t.length).toBeLessThan(90);
				expect(t).not.toMatch(/[—–]/);
			}
		});
	}
});
