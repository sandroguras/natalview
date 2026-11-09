import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';

// A local-only page to look at the reading loader without asking for a reading. Not part of the site: outside local
// development the server itself answers 404 (load runs on the server, so the status is a real 404, not a 200 page).
export const prerender = false;

export function load() {
	if (!dev) error(404);
}
