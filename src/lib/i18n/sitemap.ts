import { ARTICLES, BLOG } from '$lib/content/blog';
import { SITE_URL } from '$lib/site';
import { LOCALES, SITE_PAGES, pagePath } from './locales';

/**
 * The sitemap: a plain list of every page in every language, then the blog and its articles (English only).
 * lastmod is the day the site was built: every page is built from the same code on each deploy, so that is when they last changed. The language versions of each page
 * are named in its own head (hreflang, see head.ts), so the sitemap doesn't repeat them.
 */
export function sitemapXml(built: Date): string {
	const lastmod = built.toISOString().slice(0, 10);
	const paths = [
		...SITE_PAGES.flatMap((page) => LOCALES.map((l) => pagePath(l, page))),
		BLOG.path,
		...ARTICLES.map((a) => a.path)
	];
	const urls = paths.map(
		(path) => `  <url>\n    <loc>${SITE_URL}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
	);
	return (
		'<?xml version="1.0" encoding="UTF-8"?>\n' +
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		urls.join('\n') +
		'\n</urlset>\n'
	);
}
