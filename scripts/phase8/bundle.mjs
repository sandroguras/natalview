import { buildSync } from 'esbuild';
import assert from 'node:assert/strict';
export function engine8(phase9 = false) {
	const bundle = buildSync({
		stdin: {
			contents: `import {explorer} from './scripts/phase${phase9 ? 9 : 8}/explorer.mjs';
 import bytes from './.cache/sky${phase9 ? 9 : 8}.bin';
 import stars from './.cache/stars8.json';
 globalThis.SizusteExplorer=explorer(bytes,stars);`,
			resolveDir: process.cwd()
		},
		loader: { '.bin': 'binary' },
		format: 'iife',
		write: false,
		bundle: true,
		minify: true,
		metafile: true
	});
	assert(!JSON.stringify(bundle.metafile).includes('swisseph-wasm'));
	return bundle.outputFiles[0].text;
}
export function preview8(html, phase9 = false) {
	return (
		html
			.replace('new SwissEph()', 'new globalThis.SizusteExplorer()')
			.replaceAll(
				'Swiss Ephemeris · swisseph-wasm 0.1.0',
				'Sizuste experimental build · HYG 4.1 by David Nash (CC BY-SA 4.0)'
			)
			.replaceAll('Swiss Ephemeris', 'Sizuste preview')
			.replace('Swiss estimate', 'Experimental estimate')
			.replace(
				'Choose a star for the first dawn or last dusk of its visibility season.',
				phase9
					? 'Experimental visibility estimates can vary by several days with sky conditions.'
					: 'Heliacal visibility is unavailable in this experimental build.'
			) +
		'\n<!-- Bright and named star extract from HYG 4.1 by David Nash, https://github.com/astronexus/HYG-Database. Selected fields and revised designations licensed under https://creativecommons.org/licenses/by-sa/4.0/ -->'
	);
}
