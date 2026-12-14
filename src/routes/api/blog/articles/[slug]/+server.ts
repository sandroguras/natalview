import { articleStatus, correctArticle } from '$lib/server/blog/api';
import { blogDeps } from '$lib/server/blog/site';
import type { RequestHandler } from './$types';

export const prerender = false;

/** Where an article stands. */
export const GET: RequestHandler = ({ request, params, url }) => articleStatus(request, params.slug, blogDeps(url));
/** A correction. */
export const PUT: RequestHandler = ({ request, params, url }) => correctArticle(request, params.slug, blogDeps(url));
