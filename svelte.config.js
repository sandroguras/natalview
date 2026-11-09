import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/**
 * Vercel's adapter: every page is still prerendered to static HTML (see +layout.ts); it only adds room for
 * server endpoints (the reading), which run as Vercel functions.
 * @type {import('@sveltejs/kit').Config}
 */
export default {
	preprocess: vitePreprocess(),
	kit: { adapter: adapter() }
};
