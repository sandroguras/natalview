import { loadAbout } from '$lib/content/about';
import { isLocale, LOCALES, type Locale } from '$lib/i18n/locales';

/** One prerendered About page per language: "/about/" for English, "/ru/about/", "/ja/about/" … for the rest. */
export const entries = () => [{ lang: '' }, ...LOCALES.filter((l) => l !== 'en').map((lang) => ({ lang }))];

export async function load({ params }) {
	const locale: Locale = isLocale(params.lang) ? params.lang : 'en';
	return { about: await loadAbout(locale) };
}
