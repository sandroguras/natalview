import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/**
 * Vercel's adapter: every page is still prerendered to static HTML (see +layout.ts); it only adds room for
 * server endpoints (the reading), which run as Vercel functions.
 * @type {import('@sveltejs/kit').Config}
 */
export default {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter(),
		// The blog's saved pages are made without the slash at the end of their address (trailingSlash in
		// src/routes/blog/+page.server.ts), so a relative address in them would point to the wrong place.
		paths: { relative: false },
		prerender: {
			// "#compatibility" names the home page's Compatibility tab, which the page opens itself (src/lib/form/homeTabs.ts),
			// so no element carries that id. Any other missing "#…" still fails the build.
			handleMissingId: ({ id, message }) => {
				if (id !== 'compatibility') throw new Error(message);
			}
		}
	}
};
