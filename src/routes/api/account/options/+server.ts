import { env } from '$env/dynamic/private';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/** Not prerendered: the pages are built without these settings, so the browser asks here which sign-in buttons to show. */
export const prerender = false;

export const GET: RequestHandler = () => json({ google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) });
