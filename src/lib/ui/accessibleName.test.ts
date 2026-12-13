import { describe, expect, it } from 'vitest';
import { PILLS } from '$lib/form/pills';
import { LOCALES, loadMessages } from '$lib/i18n';
import { LOCALE_INFO } from '$lib/i18n/locales';
import { accessibleName } from './accessibleName';

describe('accessibleName', () => {
	it('keeps a full name that already holds the word on the button', () => {
		expect(accessibleName('Natal', 'Natal chart')).toBe('Natal chart');
		expect(accessibleName('Astral', 'Thème astral')).toBe('Thème astral');
	});
	it('puts the word on the button first when the full name is another word', () => {
		expect(accessibleName('Match', 'Compatibility')).toBe('Match: Compatibility');
	});
	// "Click Match" in voice control finds a button by its name, so the name has to hold what is written on it.
	it.each(LOCALES)('holds the visible word for every tool, the language and the theme (%s)', async (locale) => {
		const m = await loadMessages(locale);
		const lower = (s: string) => s.toLowerCase();
		for (const key of PILLS)
			expect(lower(accessibleName(m.home[key], m.home[`${key}Full`]))).toContain(lower(m.home[key]));
		const { short } = LOCALE_INFO[locale];
		expect(lower(accessibleName(short, m.header.language))).toContain(lower(short));
		for (const word of [m.header.light, m.header.dark])
			expect(lower(accessibleName(word, m.header.themeToggle))).toContain(lower(word));
	});
});
