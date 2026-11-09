import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';

// A local-only page to look at the reading loader without asking for a reading. Not part of the site.
export const prerender = false;
export const ssr = false;

export function load() {
	if (!dev) error(404);
}
