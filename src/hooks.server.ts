import type { Handle } from '@sveltejs/kit';
import { isLocale } from '$lib/i18n/locales';
import { pageHtml } from '$lib/i18n/pageHtml';

/** Runs while pages are prerendered: fills the page shell for the page's language (see pageHtml). */
export const handle: Handle = ({ event, resolve }) => {
	const lang = event.params.lang;
	const locale = isLocale(lang) ? lang : 'en';
	return resolve(event, {
		transformPageChunk: ({ html }) => pageHtml(html, locale)
	});
};
