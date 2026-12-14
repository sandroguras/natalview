import { redirect } from '@sveltejs/kit';
import { AI_GUIDE } from '$lib/content/blog';
import type { RequestHandler } from './$types';

// The article's first address, as the list's (../+server.ts).
export const prerender = true;
export const trailingSlash = 'always';

export const GET: RequestHandler = () => {
	redirect(308, AI_GUIDE.path);
};
