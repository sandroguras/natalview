import type { Handle } from '@sveltejs/kit';
import { addressLocale } from '$lib/i18n/locales';
import { pageHtml } from '$lib/i18n/pageHtml';

/**
 * Fills the page shell for the page's language (see pageHtml): while pages are prerendered, for the blog's pages and
 * for the 404 page. A blog page made from the build's copy (src/lib/server/blog/articles.ts) is whole, but goes out as
 * a 503: Vercel then keeps the copy it has saved, and a search engine comes back later.
 */
export const handle: Handle = async ({ event, resolve }) => {
	const locale = addressLocale(event.params.lang, event.route.id, event.url.pathname);
	const response = await resolve(event, {
		transformPageChunk: ({ html }) => pageHtml(html, locale)
	});
	if (!event.locals.standIn) return response;
	const headers = new Headers(response.headers);
	headers.set('cache-control', 'no-store');
	headers.set('retry-after', '60');
	return new Response(response.body, { status: 503, headers });
};
