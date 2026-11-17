import { describe, expect, it } from 'vitest';
import { LOCALES } from '$lib/i18n/locales';
import { SITE_PRIVACY } from './sitePrivacy';
import { SITE_TERMS, SITE_TERMS_CONTACT, SITE_TERMS_LOCALES, SITE_TERMS_PRIVACY_LINK, termsPath } from './siteTerms';

const all = (lang: (typeof SITE_TERMS_LOCALES)[number]) => {
	const p = SITE_TERMS[lang];
	return [p.title, p.description, p.updated, ...p.sections.flatMap((s) => [s.heading, ...s.body])];
};

describe('SITE_TERMS', () => {
	it('has English, Russian and Ukrainian', () => {
		expect(Object.keys(SITE_TERMS).sort()).toEqual(['en', 'ru', 'uk']);
		expect([...SITE_TERMS_LOCALES].sort()).toEqual(['en', 'ru', 'uk']);
	});
	it('gives every language the same sections, paragraph for paragraph', () => {
		for (const lang of SITE_TERMS_LOCALES) {
			const { sections } = SITE_TERMS[lang];
			expect(sections.length).toBeGreaterThan(5);
			for (const s of sections) {
				expect(s.heading.trim()).not.toBe('');
				for (const p of s.body) expect(p.trim()).not.toBe('');
			}
			expect(sections.map((s) => s.body.length)).toEqual(SITE_TERMS.en.sections.map((s) => s.body.length));
		}
	});
	it('uses no long dashes', () => {
		for (const lang of SITE_TERMS_LOCALES) for (const t of all(lang)) expect(t).not.toMatch(/[—–]/);
	});
	it('gives the contact address, the price, the limits and the refund window in every language', () => {
		expect(SITE_TERMS_CONTACT).toBe('hello@natalview.com');
		for (const lang of SITE_TERMS_LOCALES) {
			const text = all(lang).join('\n');
			for (const w of [SITE_TERMS_CONTACT, '$4.99', 'Stripe', 'Link', 'link.com', '60', '30', '3 ', 'Claude']) expect(text, `${lang}: ${w}`).toContain(w);
		}
	});
	it('names the buttons as the site calls them', async () => {
		const { loadMessages } = await import('$lib/i18n');
		for (const lang of SITE_TERMS_LOCALES) {
			const m = await loadMessages(lang);
			const text = all(lang).join('\n');
			for (const w of [m.people.title, m.account.plan.manage, m.download.text]) expect(text, `${lang}: ${w}`).toContain(w);
		}
	});
	it('names the operator as the privacy page does', () => {
		for (const lang of SITE_TERMS_LOCALES) {
			expect(all(lang).join('\n')).toContain('NatalView');
			expect(SITE_PRIVACY[lang].title).toContain('NatalView');
		}
	});
});

describe('the privacy link and the deletion wording', () => {
	it('names the privacy policy once, by the words the page turns into a link', () => {
		for (const lang of SITE_TERMS_LOCALES) {
			const text = all(lang).join('\n');
			expect(text.split(SITE_TERMS_PRIVACY_LINK[lang]).length - 1, lang).toBe(1);
		}
	});
	it('says what the privacy page says: the plan is cancelled at once and Stripe is asked to delete the customer record', () => {
		const want = { en: 'asks Stripe to delete your customer record', ru: 'просит Stripe удалить твою запись клиента', uk: 'просить Stripe видалити твій запис клієнта' };
		for (const lang of SITE_TERMS_LOCALES) {
			const deleting = SITE_TERMS[lang].sections.find((s) => s.body.some((b) => b.includes(want[lang])));
			expect(deleting, lang).toBeTruthy();
			expect(SITE_PRIVACY[lang].sections.flatMap((s) => s.body).join(' '), lang).toContain(want[lang]);
		}
		expect(all('en').join('\n')).not.toContain('is deleted too');
	});
});

describe('termsPath', () => {
	it('links Russian and Ukrainian to their own page, every other language to the English one', () => {
		expect(termsPath('en')).toBe('/terms/');
		expect(termsPath('ru')).toBe('/ru/terms/');
		expect(termsPath('uk')).toBe('/uk/terms/');
		for (const l of LOCALES.filter((l) => !['ru', 'uk'].includes(l))) expect(termsPath(l)).toBe('/terms/');
	});
});
