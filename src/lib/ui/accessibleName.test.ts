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
	it('counts only whole words: a part of a longer one is not what a person says', () => {
		expect(accessibleName('Horoskop', 'Geburtshoroskop')).toBe('Horoskop: Geburtshoroskop');
		expect(accessibleName('Hell', 'Zwischen hellem und dunklem Modus')).toBe(
			'Hell: Zwischen hellem und dunklem Modus'
		);
	});
	it('moves a word out of the brackets, which voice control and the WCAG rule may leave out', () => {
		expect(accessibleName('Джйотиш', 'Ведическая карта (Джйотиш)')).toBe('Джйотиш: Ведическая карта');
		expect(accessibleName('印度占星', '吠陀星盘（印度占星）')).toBe('印度占星: 吠陀星盘');
		expect(accessibleName('Vedisch', 'Vedisches Horoskop (Jyotish)')).toBe('Vedisch: Vedisches Horoskop (Jyotish)');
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
