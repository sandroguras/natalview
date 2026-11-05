import { sveltekit } from '@sveltejs/kit/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * swisseph-wasm finds its .wasm and .data files relative to its own module URL, which breaks once Vite
 * bundles it. In the browser we serve both from /sweph/ (copied there by scripts/copy-sweph.mjs).
 */
function swissEphAssets(): Plugin {
	return {
		name: 'swisseph-assets',
		transform(code, id) {
			if (!id.replace(/\\/g, '/').includes('swisseph-wasm/src/swisseph.js')) return null;
			const from = "new URL('../wasm/' + path, import.meta.url).href";
			if (!code.includes(from)) this.error('swisseph-assets: expected locateFile code not found; check the swisseph-wasm version');
			return code.replace(from, "'/sweph/' + path");
		}
	};
}

export default defineConfig({
	plugins: [swissEphAssets(), sveltekit()],
	optimizeDeps: { exclude: ['swisseph-wasm'] },
	test: { environment: 'node', include: ['src/**/*.test.ts', 'tests/**/*.test.ts'] }
});
