import { error } from '@sveltejs/kit';
import { publishedArticle } from '$lib/server/blog/articles';
import { parseBody } from '$lib/server/blog/markdown';
import { SLUG, toArticle } from '$lib/server/blog/record';
import { savedPage } from '$lib/server/blog/refresh';
import { blogStore } from '$lib/server/blog/site';
import type { PageServerLoad } from './$types';

// An article that came through the blog API. A saved copy, as the list (../+page.server.ts says why "ignore").
export const prerender = false;
export const config = savedPage;
export const trailingSlash = 'ignore';

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!SLUG.test(params.slug)) error(404);
	const { record, standIn } = await publishedArticle(blogStore(), params.slug);
	// Never a 404 while the store is down: Vercel would save it in place of the article.
	if (!record) error(standIn ? 503 : 404);
	locals.standIn = standIn;
	return { article: toArticle(record), blocks: parseBody(record.body).blocks };
};
