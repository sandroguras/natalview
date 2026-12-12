import type { Handle } from '@sveltejs/kit';
import { addressLocale } from '$lib/i18n/locales';
import { pageHtml } from '$lib/i18n/pageHtml';

/** Fills the page shell for the page's language (see pageHtml): while pages are prerendered, and for the 404 page. */
export const handle: Handle = ({ event, resolve }) => {
	const locale = addressLocale(event.params.lang, event.route.id, event.url.pathname);
	return resolve(event, {
		transformPageChunk: ({ html }) => pageHtml(html, locale)
	});
};
