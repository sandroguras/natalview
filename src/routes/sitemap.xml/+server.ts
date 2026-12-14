import { sitemapXml } from '$lib/i18n/sitemap';
import { allArticles, publishedArticles } from '$lib/server/blog/articles';
import { savedPage } from '$lib/server/blog/refresh';
import { blogStore } from '$lib/server/blog/site';
import { ARTICLES } from '$lib/content/blog';
import type { RequestHandler } from './$types';

// A saved copy, made again when the blog API changes an article. The site's own pages keep the day of the build.
export const prerender = false;
export const config = savedPage;
// A file, not a folder: /sitemap.xml with no slash after it.
export const trailingSlash = 'never';

export const GET: RequestHandler = async ({ locals }) => {
	const { records, standIn } = await publishedArticles(blogStore());
	locals.standIn = standIn;
	const inCode = new Set<string>(ARTICLES.map((a) => a.path));
	const stored = allArticles(records).filter((a) => !inCode.has(a.path));
	return new Response(sitemapXml(new Date(__BUILT__), stored), {
		headers: { 'content-type': 'application/xml; charset=utf-8' }
	});
};
