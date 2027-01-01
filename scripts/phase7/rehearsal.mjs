import { sveltekit } from '@sveltejs/kit/vite';
import { resolve } from 'node:path';
export default {
	plugins: [
		{
			name: 'phase7',
			enforce: 'pre',
			load(id) {
				if (id === resolve('src/lib/astro/ephemeris.ts'))
					return "export * from '../../../scripts/phase7/adapter.mjs';";
			}
		},
		sveltekit()
	],
	test: { environment: 'node', include: ['src/**/*.test.ts', 'tests/**/*.test.ts'] }
};
