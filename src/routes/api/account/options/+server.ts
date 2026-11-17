import { env } from '$env/dynamic/private';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/** Not prerendered: the pages are built without these settings, so the browser asks here which sign-in buttons to show. */
export const prerender = false;

/**
 * The same for every visitor and read from the settings only (no session, no database), so it may be cached: a
 * change of settings shows within minutes.
 */
export const GET: RequestHandler = () =>
	json(
		{ google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) },
		{ headers: { 'cache-control': 'public, max-age=60, s-maxage=300' } }
	);
