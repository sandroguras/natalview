import { env } from '$env/dynamic/private';
import { handleFingerprint } from '$lib/server/chartApi/png';
import type { RequestHandler } from './$types';

/** Not prerendered: a Vercel function that only the Telegram bot calls, with a key. */
export const prerender = false;

export const POST: RequestHandler = async ({ request }) =>
	handleFingerprint(await request.text(), request.headers.get('authorization'), { key: env.CHART_API_KEY ?? '' });
