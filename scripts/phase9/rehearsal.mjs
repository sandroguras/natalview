import base from '../phase8/rehearsal.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
export default {
	...base,
	plugins: [
		{
			name: 'phase9',
			enforce: 'pre',
			resolveId(id) {
				if (id === './server-data.mjs') return '\0phase9-data';
			},
			load(id) {
				if (id === '\0phase9-data')
					return 'export default ' + JSON.stringify(readFileSync('.cache/sky9.bin', 'base64'));
				if (id === resolve('src/lib/astro/ephemeris.ts'))
					return "export * from '../../../scripts/phase9/runtime.mjs';";
			}
		},
		...base.plugins.slice(1)
	]
};
