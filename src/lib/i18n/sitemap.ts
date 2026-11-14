import { SITE_URL } from '$lib/site';
import { HREFLANG, LOCALES, SITE_PAGES, pagePath } from './locales';

/**
 * The sitemap: every page in every language, each with all its language versions (and x-default at the English
 * one), so search engines see them as one page in 13 languages. No lastmod: a made-up date is worse than none.
 */
export function sitemapXml(): string {
	const urls = SITE_PAGES.flatMap((page) => {
		const alternates = [
			...LOCALES.map((l) => `    <xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${SITE_URL}${pagePath(l, page)}"/>`),
			`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${pagePath('en', page)}"/>`
		].join('\n');
		return LOCALES.map((l) => `  <url>\n    <loc>${SITE_URL}${pagePath(l, page)}</loc>\n${alternates}\n  </url>`);
	});
	return (
		'<?xml version="1.0" encoding="UTF-8"?>\n' +
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
		urls.join('\n') +
		'\n</urlset>\n'
	);
}
