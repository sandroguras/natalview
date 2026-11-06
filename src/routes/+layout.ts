import { loadTexts } from '$lib/content/placements';
import { loadMessages } from '$lib/i18n';
import { isLocale, type Locale } from '$lib/i18n/locales';

export const prerender = true;
export const ssr = true;
// Language pages are folders (/ru/index.html), so their address ends with a slash.
export const trailingSlash = 'always';

export async function load({ params }) {
	const locale: Locale = isLocale(params.lang) ? params.lang : 'en';
	const [messages, texts] = await Promise.all([loadMessages(locale), loadTexts(locale)]);
	return { locale, messages, texts };
}
