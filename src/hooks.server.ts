import type { Handle } from '@sveltejs/kit';
import { isLocale } from '$lib/i18n/locales';
import { REDIRECT_SCRIPT } from '$lib/i18n/redirect';

/**
 * Runs while pages are prerendered: puts the page's language in <html lang> (so screen readers and CSS
 * uppercase, e.g. Turkish İ, are right) and, on the English root only, the browser-language redirect.
 */
export const handle: Handle = ({ event, resolve }) => {
	const lang = event.params.lang;
	const locale = isLocale(lang) ? lang : 'en';
	return resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('%lang%', locale).replace('%redirect%', locale === 'en' ? `<script>${REDIRECT_SCRIPT}</script>` : '')
	});
};
