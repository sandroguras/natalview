import { boundaries50 } from './boundaries50.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { build, buildSync } from 'esbuild';
import en from '../../src/lib/i18n/messages/en.ts';
const read = (f) => fs.readFileSync(f, 'utf8'),
	b = (f) => fs.readFileSync(f).toString('base64'),
	src = (f) => read(path.join(import.meta.dirname, f));
let tokens = read('src/app.css').split(":root[data-theme='dark'] {")[1].split('\n* {')[0];
tokens = ":root[data-theme='dark'] {" + tokens;
for (let [name, f, w] of [
	['Cormorant', 'cormorant-garamond', 500],
	['Instrument', 'instrument-sans', 400],
	['Instrument', 'instrument-sans', 600],
	['Plex', 'ibm-plex-mono', 400]
])
	tokens +=
		'@font-face{font-family:' +
		name +
		';font-weight:' +
		w +
		';src:url(data:font/woff2;base64,' +
		b('node_modules/@fontsource/' + f + '/files/' + f + '-latin-' + w + '-normal.woff2') +
		')}';
const root = 'node_modules/swisseph-wasm/',
	p = root + 'wasm/swisseph.';
const phase9 = process.argv.includes('--phase9');
const experimental = phase9 || process.argv.includes('--phase8');
const phase8 = experimental ? await import('../../scripts/phase8/bundle.mjs') : null;
const engine = phase8
	? phase8.engine8(phase9)
	: read(p + 'js').replace('export default Swisseph;', '') +
		'\nconst bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));const WasmSwissEph=cfg=>Swisseph({locateFile:p=>p,instantiateWasm:(info,done)=>WebAssembly.instantiate(bytes("' +
		b(p + 'wasm') +
		'"),info).then(r=>done(r.instance)),getPreloadedPackage:()=>bytes("' +
		b(p + 'data') +
		'").buffer});\n' +
		read(root + 'src/swisseph.js')
			.replace(/^import WasmSwissEph.*$/m, '')
			.replace('export default SwissEph;', '');

const three = buildSync({
	stdin: { contents: "import * as THREE from 'three';globalThis.THREE=THREE;", resolveDir: process.cwd() },
	bundle: true,
	write: false,
	format: 'iife',
	minify: true
}).outputFiles[0].text;
// Bundle the same pure chart routines used by the main application. The
// prototype passes in its own ephemeris results to avoid loading a second WASM.
// These exports take computed coordinates. Keep the unused app asset loaders out of this standalone bundle.
const core16 = (
	await build({
		// The geometry exports accept an already computed sky. Discard the unused loader
		// and fail if any future export would pull a runtime ephemeris into this bundle.
		plugins: phase9
			? [
					{
						name: 'precomputed-sky',
						setup(builder) {
							builder.onResolve({ filter: /^\.\/ephemeris$/ }, () => ({
								path: 'precomputed-sky',
								external: true,
								sideEffects: false
							}));
						}
					}
				]
			: [],
		stdin: {
			contents: `
 export {Observer,Rotation_EQJ_HOR,Constellation,Rotation_EQD_EQJ,Rotation_EQJ_ECT,Rotation_ECT_EQJ,Rotation_GAL_EQJ,CombineRotation} from 'astronomy-engine';
 export {NORTH_HOUSES,SOUTH_CELLS,labelRows} from './src/lib/vedic/squareLayout';
 export {buildDasha,currentPeriod} from './src/lib/vedic/dasha';
 export {nakshatraOf,nakshatraLord,navamsaSign,signOf} from './src/lib/vedic/nakshatra';
 export {findDrishti} from './src/lib/vedic/drishti';
 export {dignityOf} from './src/lib/vedic/dignity';
 export {buildLines,lineDistance,MAP_PLANETS} from './src/lib/astro/lines';
 `,
			resolveDir: process.cwd()
		},
		bundle: true,
		write: false,
		format: 'iife',
		globalName: 'core16',
		define: { 'import.meta.env.SSR': 'false' },
		external: ['node:module', 'sizuste-ephemeris'],
		minify: true
	})
).outputFiles[0].text;
if (phase9 && (core16.includes('precomputed-sky') || core16.includes('sizuste-ephemeris/')))
	throw Error('Explorer core imported a second engine');
const html = src('explorer.html').replace(/\/\*([\w.-]+)\*\//g, (tag, key) => {
	if (key === 'CORE16') return core16 + '\nconst mansions16=' + JSON.stringify(en.vedic.nakshatras) + ';';
	if (key === 'CITIES69')
		return JSON.stringify(
			JSON.parse(read('static/data/map/cities.json')).cities.map((row) => row.slice(0, 5))
		).replaceAll('<', '\\u003c');
	if (key === 'BORDERS50')
		return JSON.stringify(boundaries50(read('node_modules/astronomy-engine/esm/astronomy.js')));
	if (key === 'GROUPS71') return JSON.stringify(b(path.join(import.meta.dirname, 'groups71.bin')));
	if (key === 'GW61') return JSON.stringify(src('gwtc61.csv'));
	if (key === 'IGRF58') return JSON.stringify(src('igrf58.txt'));
	if (key === 'STRAIN57') return JSON.stringify(src('strain57.csv'));
	if (key === 'ICE55') return JSON.stringify(src('icecat55.csv'));
	if (key === 'LAND') return src('land.json').trim();
	if (key === 'TOKENS') return tokens;
	if (key === 'PERIODS78' || key === 'LORDS85')
		return buildSync({
			entryPoints: [path.join(import.meta.dirname, key === 'LORDS85' ? 'time-lords.mjs' : 'periods77.mjs')],
			bundle: true,
			write: false,
			format: 'iife',
			globalName: key === 'LORDS85' ? 'timing85' : 'timing78'
		}).outputFiles[0].text;
	if (key === 'ENGINE') return engine;
	if (key === 'THREE') return three;
	if (!key.endsWith('.mjs')) return tag;
	return src(key).replaceAll('export ', '');
});
const out = process.argv[2] || '.cache/Time-Explorer.html';
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, phase8 ? phase8.preview8(html, phase9) : html);
const licenses = [
	'LICENSE',
	'node_modules/three/LICENSE',
	phase8 ? 'node_modules/sizuste-ephemeris/LICENSE' : 'node_modules/swisseph-wasm/LICENSE',
	...['instrument-sans', 'ibm-plex-mono', 'cormorant-garamond'].map(
		(n) => 'node_modules/@fontsource/' + n + '/LICENSE'
	)
];
fs.appendFileSync(
	out,
	'\n<!--\n' +
		licenses
			.map((f) => f + '\n' + read(f))
			.join('\n')
			.replaceAll('--', '—') +
		'\n-->'
);
