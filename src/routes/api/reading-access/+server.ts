import { json } from '@sveltejs/kit';
import { readingAccess } from '$lib/server/reading/access';
import type { RequestHandler } from './$types';

export const prerender = false;

// Keep prerendered pages global. This response is specific to the current visitor.
export const GET: RequestHandler = ({ request }) => {
	const { provider, available } = readingAccess(request.headers);
	return json(available ? provider : null, { headers: { 'cache-control': 'private, no-store' } });
};
