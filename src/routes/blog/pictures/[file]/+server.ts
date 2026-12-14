import { error } from '@sveltejs/kit';
import { blogStore } from '$lib/server/blog/site';
import { isPictureName } from '$lib/server/blog/validate';
import type { RequestHandler } from './$types';

// A picture that came through the blog API. Its name is made from its content, so a saved copy is good for ever. From
// the next deploy on it is a plain file of the site (scripts/blog-snapshot.mjs), and this is not asked any more.
export const prerender = false;
export const config = { isr: { expiration: false } };
export const trailingSlash = 'ignore';

export const GET: RequestHandler = async ({ params }) => {
	const store = blogStore();
	if (!store || !isPictureName(params.file)) error(404);
	const bytes = await store.picture(params.file).catch(() => error(503));
	if (!bytes) error(404);
	return new Response(bytes, {
		headers: {
			'content-type': 'image/jpeg',
			'cache-control': 'public, max-age=31536000, immutable',
			'x-content-type-options': 'nosniff'
		}
	});
};
