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
	// "…or text for your own AI" had no verb, and "…or to download it" no "it" to point at: each now says what it does.
	it('the hero line gets the text with a verb, and the description says what is downloaded', async () => {
		const want = {
			en: ['or get the text for your own AI', 'or to download the chart for your own AI'],
			es: ['o consigue el texto para tu propia IA', 'o para descargar la carta para tu propia IA'],
			fr: ['ou obtenez le texte pour votre propre IA', 'ou pour télécharger le thème pour votre propre IA'],
			it: ['o ottieni il testo per la tua IA', 'o per scaricare il tema per la tua IA'],
			pt: ['ou pegue o texto para a sua própria IA', 'ou para baixar o mapa para a sua própria IA'],
			ro: ['sau ia textul pentru asistentul tău AI', 'sau pentru a descărca harta pentru asistentul tău AI']
		} as const;
		for (const [lang, [lede, description]] of Object.entries(want)) {
			const m = await loadMessages(lang as keyof typeof want);
			expect(m.hero.lede, lang).toContain(lede);
			expect(m.head.description, lang).toContain(description);
		}
	});
	// The account strings around them speak informally ("попробуй", "спробуй", "versuch"): the payment errors too.
	it('ru, uk and de: the payment errors use the informal register of the account strings', async () => {
		const formal = { ru: /Попробуйте|Проверьте/, uk: /Спробуйте|Перевірте/, de: /\bSie\b|Prüfe |konnte nicht gestartet werden/ } as const;
		const informal = { ru: /попробуй/i, uk: /спробуй/i, de: /versuch es/i } as const;
		for (const lang of ['ru', 'uk', 'de'] as const) {
			const { unavailable, failed } = (await loadMessages(lang)).account.plan;
			for (const t of [unavailable, failed]) {
				expect(t, `${lang}: ${t}`).not.toMatch(formal[lang]);
				expect(t, `${lang}: ${t}`).toMatch(informal[lang]);
			}
		}
	});
	for (const lang of SITE_PRIVACY_LOCALES) {
		it(`${lang}: the privacy page covers billing`, () => {
			const text = JSON.stringify(SITE_PRIVACY[lang]);
			for (const w of ['Stripe', 'Link']) expect(text).toContain(w);
			expect(SITE_PRIVACY[lang].sections[0].body[0]).not.toMatch(/получить разбор|отримати розбір|get a reading/i);
		});
	}
});
