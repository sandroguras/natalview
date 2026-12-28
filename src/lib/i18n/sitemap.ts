import { BLOG, GUIDES, guidePath } from '$lib/content/guides';
import { SITE_URL } from '$lib/site';
import { LOCALES, SITE_PAGES, pagePath } from './locales';

// Omit optional lastmod until we track significant edits per URL. Rebuilding alone
// doesn't change a page's content. Language alternates are declared in its head.
export function sitemapXml(): string {
	const paths = [
		...SITE_PAGES.flatMap((page) => LOCALES.map((l) => pagePath(l, page))),
		...LOCALES.map((locale) => guidePath(BLOG, locale)),
		...GUIDES.flatMap((g) => (g.translated ? LOCALES.map((l) => guidePath(g, l)) : [g.path]))
	];
	const urls = paths.map((path) => `  <url>\n    <loc>${SITE_URL}${path}</loc>\n  </url>`);
	return (
		'<?xml version="1.0" encoding="UTF-8"?>\n' +
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		urls.join('\n') +
		'\n</urlset>\n'
	);
}
