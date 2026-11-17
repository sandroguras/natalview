// Readings need an account now (a short one free, full ones on the monthly plan), so no line may promise a free
// reading, or a reading without an account. The charts themselves stay free and without signup.
import { describe, expect, it } from 'vitest';
import { LOCALES } from '$lib/i18n/locales';
import { loadMessages } from '$lib/i18n';
import { SITE_PRIVACY, SITE_PRIVACY_LOCALES } from '$lib/content/sitePrivacy';

describe('copy about what is free', () => {
	for (const lang of LOCALES) {
		it(`${lang}: the FAQ names the plan's price, and no line promises a free reading`, async () => {
			const m = await loadMessages(lang);
			expect(m.faq.natal[0].a).toContain('$4.99');
			expect(m.faq.pair[2].a).toContain('$4.99');
			// The lines that used to say readings are free keep no "free" next to the word reading: they now say sign in.
			const lines = [m.head.description, m.hero.lede, m.deep.hint, m.reading.tipLead];
			for (const l of lines) expect(l, `${lang}: ${l}`).not.toMatch(/free reading|kostenlose Deutung|Readings here are free/i);
		});
	}
	it('en: the home page, the pair and the Vedic descriptions no longer promise a reading', async () => {
		const m = await loadMessages('en');
		expect(m.head.description).not.toMatch(/reading right here/i);
		expect(m.hero.lede).toMatch(/sign in/i);
		expect(m.deep.hint).not.toMatch(/free/i);
		expect(m.reading.tipLead).not.toMatch(/free/i);
		expect(m.faq.natal[0].a).toMatch(/free account/i);
	});
	for (const lang of SITE_PRIVACY_LOCALES) {
		it(`${lang}: the privacy page covers billing`, () => {
			const text = JSON.stringify(SITE_PRIVACY[lang]);
			for (const w of ['Stripe', 'Link']) expect(text).toContain(w);
			expect(SITE_PRIVACY[lang].sections[0].body[0]).not.toMatch(/получить разбор|отримати розбір|get a reading/i);
		});
	}
});
