import { allArticles, publishedArticles } from '$lib/server/blog/articles';
import { savedPage } from '$lib/server/blog/refresh';
import { blogStore } from '$lib/server/blog/site';
import type { PageServerLoad } from './$types';

// A saved copy on Vercel, made again when the blog API changes an article (src/lib/server/blog/refresh.ts).
export const prerender = false;
export const config = savedPage;
// Vercel asks for a saved page without the slash at the end. "always" would answer with a redirect to the slash, and
// that would be saved, for ever in a circle. vercel.json adds the slash for visitors.
export const trailingSlash = 'ignore';

export const load: PageServerLoad = async ({ locals }) => {
	const { records, standIn } = await publishedArticles(blogStore());
	locals.standIn = standIn;
	return { articles: allArticles(records) };
};
