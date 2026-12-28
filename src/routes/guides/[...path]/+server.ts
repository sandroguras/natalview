import { redirect } from '@sveltejs/kit';
import { BLOG } from '$lib/content/guides';
import type { RequestHandler } from './$types';

export const prerender = false;
export const trailingSlash = 'ignore';

export const GET: RequestHandler = ({ url }) => {
	const slug = url.pathname.slice('/guides/'.length).replace(/\/$/, '');
	redirect(301, BLOG.path + (slug ? slug + '/' : '') + url.search);
};
