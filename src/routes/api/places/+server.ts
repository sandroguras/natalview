import { env } from '$env/dynamic/private';
import { handlePlaces } from '$lib/server/chartApi/places';
import type { RequestHandler } from './$types';

export const prerender = false;

/** event.fetch serves static/ on the same origin, which is where the place shards live. */
export const POST: RequestHandler = async ({ request, fetch }) =>
	handlePlaces(await request.text(), request.headers.get('authorization'), { key: env.CHART_API_KEY ?? '', fetchFn: fetch });
