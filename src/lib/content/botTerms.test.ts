import { describe, expect, it } from 'vitest';
import { BOT_TERMS, BOT_TERMS_CONTACT, BOT_TERMS_LOCALES } from './botTerms';

const all = (lang: (typeof BOT_TERMS_LOCALES)[number]) => {
	const p = BOT_TERMS[lang];
	return [p.title, p.updated, ...p.sections.flatMap((s) => [s.heading, ...s.body])];
};

describe('BOT_TERMS', () => {
	it('has English, Russian and Ukrainian', () => {
		expect(Object.keys(BOT_TERMS).sort()).toEqual(['en', 'ru', 'uk']);
		expect([...BOT_TERMS_LOCALES].sort()).toEqual(['en', 'ru', 'uk']);
	});
	it('gives every language the same sections and paragraphs', () => {
		for (const lang of BOT_TERMS_LOCALES) {
			const { sections } = BOT_TERMS[lang];
			expect(sections).toHaveLength(BOT_TERMS.en.sections.length);
			for (const s of sections) {
				expect(s.heading.trim()).not.toBe('');
				expect(s.body.length).toBeGreaterThan(0);
			}
			expect(sections.map((s) => s.body.length)).toEqual(BOT_TERMS.en.sections.map((s) => s.body.length));
		}
	});
	it('uses no long dashes and no exclamation marks', () => {
		for (const lang of BOT_TERMS_LOCALES)
			for (const t of all(lang)) {
				expect(t).not.toMatch(/[—–]/);
				expect(t).not.toContain('!');
			}
	});
	it('names both prices with the right plural, and the free questions with their limit', () => {
		const words = { en: 'Stars', ru: 'звёзд', uk: 'зірок' } as const;
		const free = { en: 'free, up to 3 in 24 hours', ru: 'бесплатны, до 3 за 24 часа', uk: 'безкоштовні, до 3 за 24 години' } as const;
		for (const lang of BOT_TERMS_LOCALES) {
			const text = all(lang).join('\n');
			for (const n of [25, 35]) expect(text).toContain(`${n} ${words[lang]}`);
			expect(text).not.toContain(`10 ${words[lang]}`);
			expect(text).toContain(free[lang]);
		}
	});
	it('says the invoice shows the price, and names /paysupport, 14 days and the contact', () => {
		expect(BOT_TERMS_CONTACT).toBe('privacy@natalview.com');
		for (const lang of BOT_TERMS_LOCALES) {
			const text = all(lang).join('\n');
			expect(text).toContain('/paysupport');
			expect(text).toContain('14');
			expect(text).toContain(BOT_TERMS_CONTACT);
			expect(text).toContain('Claude');
		}
	});
});
