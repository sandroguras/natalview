import { redirect } from '@sveltejs/kit';
import { BLOG } from '$lib/content/guides';
import type { RequestHandler } from './$types';

export const prerender = false;
export const trailingSlash = 'ignore';

export const GET: RequestHandler = ({ url }) => {
	const suffix = url.pathname.slice('/guides'.length).replace(/\/$/, '');
	redirect(308, BLOG.path + suffix + url.search);
};
