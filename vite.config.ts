import { statSync } from 'node:fs';
import { sveltekit } from '@sveltejs/kit/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { SWEPH_SOURCE, swephVersion } from './scripts/sweph-version.mjs';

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
			const start = code.indexOf('// Browser environment');
			const end = code.indexOf('\n    }\n\n    this.#module = await WasmSwissEph(moduleConfig)', start);
			if (start < 0 || end < 0) this.error('swisseph-assets: check the swisseph-wasm browser configuration');
			const size = (ext: string) => statSync(new URL(`swisseph.${ext}`, SWEPH_SOURCE)).size;
			const config = `moduleConfig = await browserEngine(${JSON.stringify(base)}, ${size('wasm')}, ${size('data')});`;
			return (
				`import { browserEngine } from '$lib/astro/browserEngine';\n` +
				code.slice(0, start) +
				config +
				code.slice(end)
			);
		}
	};
}

export default defineConfig({
	plugins: [swissEphAssets(), sveltekit()],
	optimizeDeps: { exclude: ['swisseph-wasm'] },
	test: { environment: 'node', include: ['src/**/*.test.ts', 'tests/**/*.test.ts'] }
});
