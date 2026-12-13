import { redirect } from '@sveltejs/kit';
import { BLOG } from '$lib/content/guides';
import type { RequestHandler } from './$types';

// "Blog" is the name on the link: the address someone types after it leads to the list too.
export const prerender = true;
export const trailingSlash = 'always';

export const GET: RequestHandler = () => {
	redirect(308, BLOG.path);
};
