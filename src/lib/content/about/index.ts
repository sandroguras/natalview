import type { Locale } from '$lib/i18n/locales';

/** The About page's copy: a title, a lead paragraph and short sections. "{contact}" marks where the address goes. */
export interface AboutText {
	title: string;
	intro: string;
	sections: { heading: string; body: string[] }[];
}

/** The address readers can write to about the site (the same mailbox as the bot's privacy page). */
export const ABOUT_CONTACT = 'privacy@natalview.com';

const files = import.meta.glob<AboutText>('./*.json', { import: 'default' });

/** The About copy in a language, falling back to English while a translation is missing. */
export async function loadAbout(locale: Locale): Promise<AboutText> {
	const load = files[`./${locale}.json`] ?? files['./en.json'];
	return load();
}
