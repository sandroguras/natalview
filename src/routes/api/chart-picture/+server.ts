import { env } from '$env/dynamic/private';
import { handleChartPicture } from '$lib/server/chartApi/picture';
import type { RequestHandler } from './$types';

/** Not prerendered: a Vercel function that only the Telegram bot calls, with a key. */
export const prerender = false;

/** Drawing the picture takes longer than the chart call. */
export const config = { maxDuration: 15 };

export const POST: RequestHandler = async ({ request }) =>
	handleChartPicture(await request.text(), request.headers.get('authorization'), { key: env.CHART_API_KEY ?? '' });
