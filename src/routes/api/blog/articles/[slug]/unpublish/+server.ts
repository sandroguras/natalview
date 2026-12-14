import { unpublishArticle } from '$lib/server/blog/api';
import { blogDeps } from '$lib/server/blog/site';
import type { RequestHandler } from './$types';

export const prerender = false;

export const POST: RequestHandler = ({ request, params, url }) => unpublishArticle(request, params.slug, blogDeps(url));
