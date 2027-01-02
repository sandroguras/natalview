import { readFileSync, readdirSync } from 'node:fs';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';
export default defineConfig({
	// The package ships ESM in a .js file without a module type. Bundle it so
	// serverless Node can load the reading routes with module detection disabled.
	ssr: { noExternal: ['astronomy-engine'] },
	plugins: [
		{
			name: 'sizuste-server-tables',
			resolveId(id) {
				if (id === 'virtual:sky') return '\0virtual:sky';
			},
			load(id, options) {
				if (id !== '\0virtual:sky') return;
				if (!options?.ssr) throw Error('Server ephemeris must stay out of browser chunks');
				const tables: Record<string, string> = {};
				for (const file of readdirSync('static'))
					if (/^sky-[a-f0-9]{64}\.bin$/.test(file))
						tables[file.slice(4, -4)] = readFileSync('static/' + file, 'base64');
				return 'export const tables=' + JSON.stringify(tables);
			}
		},
		sveltekit()
	],
	test: { environment: 'node', include: ['src/**/*.test.ts', 'tests/**/*.test.ts'] }
});
