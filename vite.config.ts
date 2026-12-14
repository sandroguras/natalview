import { sveltekit } from '@sveltejs/kit/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { swephVersion } from './scripts/sweph-version.mjs';

/**
 * swisseph-wasm finds its .wasm and .data files relative to its own module URL, which breaks once Vite
 * bundles it. In the browser we serve both from /sweph/<version>/ (copied there by scripts/copy-sweph.mjs),
 * an address that changes with the files, so the browser keeps them instead of asking again on every page.
 */
function swissEphAssets(): Plugin {
	const base = `/sweph/${swephVersion()}/`;
	return {
		name: 'swisseph-assets',
		transform(code, id) {
			if (!id.replace(/\\/g, '/').includes('swisseph-wasm/src/swisseph.js')) return null;
			const from = "new URL('../wasm/' + path, import.meta.url).href";
			if (!code.includes(from))
				this.error('swisseph-assets: expected locateFile code not found; check the swisseph-wasm version');
			return code.replace(from, `${JSON.stringify(base)} + path`);
		}
	};
}

export default defineConfig({
	plugins: [swissEphAssets(), sveltekit()],
	define: { __BUILT__: JSON.stringify(new Date().toISOString()) },
	optimizeDeps: { exclude: ['swisseph-wasm'] },
	test: { environment: 'node', include: ['src/**/*.test.ts', 'tests/**/*.test.ts'] }
});
