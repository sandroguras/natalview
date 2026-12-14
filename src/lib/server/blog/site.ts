import { randomBytes } from 'node:crypto';
import { env } from '$env/dynamic/private';
import { SITE_URL } from '$lib/site';
import type { Deps } from './api';
import { refreshPages } from './refresh';
import { storeFrom } from './store';

/** This deployment's store, or null when it has none. */
export const blogStore = () => storeFrom(env);

/** What the API's calls need, for a request to this address. */
export function blogDeps(url: URL): Deps {
	const key = env.BLOG_API_KEY ?? '';
	// Saved pages belong to the address they were asked at: on the live site that is the public one, whichever address
	// the call came in on.
	const origin = env.VERCEL_ENV === 'production' ? SITE_URL : url.origin;
	return {
		key,
		store: blogStore(),
		origin,
		refresh: (slug, live) => refreshPages(slug, live, { origin, key, bypass: env.VERCEL_AUTOMATION_BYPASS_SECRET }),
		now: () => new Date(),
		newToken: () => randomBytes(24).toString('base64url')
	};
}
