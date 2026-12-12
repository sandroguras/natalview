import { loadTexts } from '$lib/content/placements';
import { loadMessages } from '$lib/i18n';
import { addressLocale, type Locale } from '$lib/i18n/locales';

export const prerender = true;
export const ssr = true;
// Language pages are folders (/ru/index.html), so their address ends with a slash.
export const trailingSlash = 'always';

export async function load({ params, route, url, untrack }) {
	// A missing page (404) takes its language from the address. The route and address are read untracked, so
	// the layout still loads again only when the language changes; the error page's links therefore reload.
	const lang = params.lang;
	const locale: Locale = untrack(() => addressLocale(lang, route.id, url.pathname));
	const [messages, texts] = await Promise.all([loadMessages(locale), loadTexts(locale)]);
	return { locale, messages, texts };
}
