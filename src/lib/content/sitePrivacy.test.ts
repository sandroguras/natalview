import { describe, expect, it } from 'vitest';
import { LOCALES } from '$lib/i18n/locales';
import { SITE_PRIVACY, SITE_PRIVACY_CONTACT, SITE_PRIVACY_LOCALES, privacyPath } from './sitePrivacy';

const all = (lang: (typeof SITE_PRIVACY_LOCALES)[number]) => {
	const p = SITE_PRIVACY[lang];
	return [p.title, p.description, p.updated, ...p.sections.flatMap((s) => [s.heading, ...s.body])];
};

describe('SITE_PRIVACY', () => {
	it('has English, Russian and Ukrainian', () => {
		expect(Object.keys(SITE_PRIVACY).sort()).toEqual(['en', 'ru', 'uk']);
		expect([...SITE_PRIVACY_LOCALES].sort()).toEqual(['en', 'ru', 'uk']);
	});
	it('gives every language the same sections, paragraph for paragraph', () => {
		for (const lang of SITE_PRIVACY_LOCALES) {
			const { sections } = SITE_PRIVACY[lang];
			for (const s of sections) {
				expect(s.heading.trim()).not.toBe('');
				for (const p of s.body) expect(p.trim()).not.toBe('');
			}
			// So a translation cannot quietly drop a statement.
			expect(sections.map((s) => s.body.length)).toEqual(SITE_PRIVACY.en.sections.map((s) => s.body.length));
		}
	});
	it('uses no long dashes', () => {
		for (const lang of SITE_PRIVACY_LOCALES) for (const t of all(lang)) expect(t).not.toMatch(/[—–]/);
	});
	// The email stays on the Stripe customer: the page says it goes there, and that deleting only asks Stripe to delete it.
	it('says what goes to Stripe and that deleting the account asks Stripe to delete the customer record', () => {
		const say: Record<(typeof SITE_PRIVACY_LOCALES)[number], string[]> = {
			en: ['your account’s email address and its account number go to Stripe', 'asks Stripe to delete your customer record'],
			ru: ['адрес почты твоего аккаунта и его номер передаются Stripe', 'просит Stripe удалить твою запись клиента'],
			uk: ['адреса пошти твого акаунта та його номер передаються Stripe', 'просить Stripe видалити твій запис клієнта']
		};
		for (const lang of SITE_PRIVACY_LOCALES) {
			const text = all(lang).join('\n');
			for (const w of say[lang]) expect(text, `${lang}: ${w}`).toContain(w);
		}
	});
	it('gives the contact address in every language', () => {
		expect(SITE_PRIVACY_CONTACT).toBe('privacy@natalview.com');
		for (const lang of SITE_PRIVACY_LOCALES) expect(all(lang).join('\n')).toContain(SITE_PRIVACY_CONTACT);
	});
	it('names who handles the data, and the encryption, in every language', () => {
		for (const lang of SITE_PRIVACY_LOCALES) {
			const text = all(lang).join('\n');
			for (const w of ['Vercel', 'Neon', 'Resend', 'Google', 'Anthropic', 'Vercel Web Analytics', 'AES-256-GCM', '10']) expect(text, `${lang}: ${w}`).toContain(w);
		}
	});
	it('names the Delete account button as the site calls it', async () => {
		const { loadMessages } = await import('$lib/i18n');
		for (const lang of SITE_PRIVACY_LOCALES) {
			const m = await loadMessages(lang);
			const text = all(lang).join('\n');
			for (const w of [m.account.deleteAccount, m.account.google, m.account.signOut, m.people.forget, m.account.plan.get]) expect(text, `${lang}: ${w}`).toContain(w);
		}
	});
});

describe('privacyPath', () => {
	it('links Russian and Ukrainian to their own page, every other language to the English one', () => {
		expect(privacyPath('en')).toBe('/privacy/');
		expect(privacyPath('ru')).toBe('/ru/privacy/');
		expect(privacyPath('uk')).toBe('/uk/privacy/');
		for (const l of LOCALES.filter((l) => !['ru', 'uk'].includes(l))) expect(privacyPath(l)).toBe('/privacy/');
	});
});
