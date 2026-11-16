import { isLocale, LOCALES, type Locale } from '$lib/i18n/locales';
import { loadVedicTexts } from '$lib/vedic/tips';

/** One prerendered Vedic page per language: "/vedic/" for English, "/ru/vedic/", "/ja/vedic/" … for the rest. */
export const entries = () => [{ lang: '' }, ...LOCALES.filter((l) => l !== 'en').map((lang) => ({ lang }))];

/**
 * The Vedic texts (the panel's summary, the table's tooltips), loaded with the page as the layout loads the Western
 * ones, so a chart opened from a link shows its summary at once rather than pushing the panel down when they arrive.
 */
export async function load({ params }) {
	const locale: Locale = isLocale(params.lang) ? params.lang : 'en';
	return { vedicTexts: await loadVedicTexts(locale) };
}
