import { createArticle } from '$lib/server/blog/api';
import { blogDeps } from '$lib/server/blog/site';
import type { RequestHandler } from './$types';

export const prerender = false;

/** A new draft. */
export const POST: RequestHandler = ({ request, url }) => createArticle(request, blogDeps(url));
