import { sitemapXml } from '$lib/i18n/sitemap';

// Written once at build time, like every page: the build's day is each address's lastmod.
export const prerender = true;
// A file, not a folder: /sitemap.xml with no slash after it.
export const trailingSlash = 'never';

export const GET = () =>
	new Response(sitemapXml(new Date()), { headers: { 'content-type': 'application/xml; charset=utf-8' } });
