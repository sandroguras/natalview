import { env } from '$env/dynamic/private';
import { handleEventChart } from '$lib/server/chartApi/event';
import type { RequestHandler } from './$types';

/** Not prerendered: a Vercel function that only an external publisher calls, with a key. See docs/event-chart-api.md. */
export const prerender = false;

export const POST: RequestHandler = async ({ request }) =>
	handleEventChart(await request.text(), request.headers.get('authorization'), { key: env.EVENT_API_KEY ?? '' });
