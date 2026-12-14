import { redirect } from '@sveltejs/kit';
import { BLOG } from '$lib/content/blog';
import type { RequestHandler } from './$types';

// The blog's first address (13 and 14 December 2026): old links and search results lead to the new one.
export const prerender = true;
export const trailingSlash = 'always';

export const GET: RequestHandler = () => {
	redirect(308, BLOG.path);
};
