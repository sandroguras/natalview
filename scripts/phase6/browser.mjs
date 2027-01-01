import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT_ROOT || '.', 'package.json'))('playwright-core');
const phase10 = process.argv.includes('--phase10');
const common = 'sky-c8f272ceb11927c59cf17f7cbd3974b86f64a78e5b159d7ca80578fc29635059.bin';
const phase9 = phase10 || process.argv.includes('--phase9');
const phase8 = phase9 || process.argv.includes('--phase8');
const compact = phase8 || process.argv.includes('--compact');
const cache = phase10
	? '.cache/benchmark10/'
	: compact
		? phase8
			? phase9
				? '.cache/benchmark9/'
				: '.cache/benchmark8/'
			: '.cache/benchmark7/'
		: process.argv.includes('--dense')
			? '.cache/dense6/'
			: '.cache/benchmark6/';
mkdirSync(cache, { recursive: true });
if (phase10) copyFileSync('static/' + common, cache + common);
else if (compact)
	copyFileSync(phase8 ? (phase9 ? '.cache/sky9.bin' : '.cache/sky8.bin') : '.cache/sky7.bin', cache + 'sky7.bin');
else {
	for (const file of ['natal.json', 'natal.bin'])
		copyFileSync('node_modules/sizuste-ephemeris/data/' + file, cache + file);
	copyFileSync(process.argv.includes('--dense') ? '.cache/dense.bin' : '.cache/minor.bin', cache + 'minor.bin');
}
writeFileSync(cache + 'swiss.ts', execFileSync('git', ['show', '525e93d^:src/lib/astro/ephemeris.ts']));
for (const key of ['baseline', 'standalone']) {
	const target = resolve(
		key === 'baseline'
			? cache + 'swiss.ts'
			: phase10
				? 'src/lib/astro/ephemeris.ts'
				: compact
					? phase8
						? 'scripts/phase8/engine.mjs'
						: 'scripts/phase7/engine.mjs'
					: 'scripts/phase6/candidate.mjs'
	);
	const bundle = await build({
		stdin: {
			contents:
				phase10 && key === 'standalone'
					? "export {buildChart} from './src/lib/astro/chart';export {initNatal as initEphemeris} from './ephemeris';"
					: "export {buildChart} from './src/lib/astro/chart'; export {initEphemeris} from './ephemeris';",
			resolveDir: process.cwd()
		},
		plugins: [
			{
				name: 'model',
				setup(b) {
					b.onResolve({ filter: /^\.\/ephemeris$/ }, () => ({ path: target }));
				}
			}
		],
		define: { 'import.meta.env.SSR': 'false' },
		external: ['swisseph-wasm'],
		format: 'esm',
		minify: true,
		bundle: true,
		metafile: true,
		outfile: cache + key + '.mjs'
	});
	if (key === 'standalone') assert.ok(!JSON.stringify(bundle.metafile).includes('swisseph'));
}
const bundles = {
	standalone: phase10
		? ['standalone.mjs', common]
		: compact
			? ['standalone.mjs', 'sky7.bin']
			: ['standalone.mjs', 'natal.json', 'natal.bin', 'minor.bin'],
	baseline: ['baseline.mjs', 'src/swisseph.js', 'wasm/swisseph.js', 'wasm/swisseph.data', 'wasm/swisseph.wasm']
};
const assets = new Map();
const sizes = {};
for (const [name, files] of Object.entries(bundles)) {
	const size = { raw: 0, gzip: 0, br: 0 };
	for (const file of files) {
		const data = readFileSync(
			(file.includes('/')
				? phase10
					? readFileSync('.cache/control9.txt', 'utf8') + '/node_modules/swisseph-wasm/'
					: 'node_modules/swisseph-wasm/'
				: cache) + file
		);
		const encoded = brotliCompressSync(data);
		size.raw += data.length;
		size.gzip += gzipSync(data, { level: 9 }).length;
		size.br += encoded.length;
		assets.set('/' + file, {
			name,
			encoded,
			type: file.endsWith('js')
				? 'text/javascript'
				: file.endsWith('wasm')
					? 'application/wasm'
					: 'application/octet-stream'
		});
	}
	sizes[name] = size;
}
console.log(sizes);
const denied = [];
let active, served;
const server = createServer((req, res) => {
	if (req.url === '/') {
		res.writeHead(200, { 'Content-Type': 'text/html' });
		res.end(
			'<link rel="icon" href="data:,">' +
				(active === 'baseline'
					? '<script type="importmap">{"imports":{"swisseph-wasm":"/src/swisseph.js"}}</script>'
					: '')
		);
		return;
	}
	const item = assets.get(req.url);
	if (!item || item.name !== active) {
		denied.push(req.url);
		res.writeHead(404);
		res.end();
		return;
	}
	res.writeHead(200, {
		'Content-Type': item.type,
		'Content-Length': item.encoded.length,
		'Content-Encoding': 'br',
		'Cache-Control': 'no-store'
	});
	served += item.encoded.length;
	res.end(item.encoded);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
	browser = await chromium.launch({ channel: 'chrome', headless: true });
	const digest = phase10
		? null
		: compact
			? readFileSync(phase8 ? (phase9 ? '.cache/sky9.sha' : '.cache/sky8.sha') : '.cache/sky7.sha', 'utf8')
			: null;
	const results = { version: browser.version(), sizes };
	for (const modern of phase10 ? [true] : compact ? [true, false, null] : [true, false]) {
		const profile = modern === null ? 'late' : modern ? 'modern' : 'extended';
		const runs = { standalone: [], baseline: [] };
		for (let round = 0; round < (compact ? 10 : 6); round++)
			for (const key of round % 2 ? ['baseline', 'standalone'] : ['standalone', 'baseline']) {
				active = key;
				served = 0;
				const page = await browser.newPage({
					viewport: { width: 1440, height: 900 }
				});
				await page.route('**/*', (route) =>
					new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
				);
				await page.goto(origin);
				const run = await page.evaluate(
					async ({ key, round, modern, digest, early }) => {
						const sample = {
							jdUT: modern === null ? 2565000 : modern ? 2451545 : 2400000,
							lat: 37,
							lon: -33,
							timeKnown: true,
							settings: {
								zodiac: 'tropical',
								node: 'true',
								houseSystem: 'placidus',
								advanced: { asteroids: ['ceres', 'pallas', 'juno', 'vesta'], disabled: [], orbs: {} }
							}
						};
						const begin = performance.now();
						if (early) window.natalSkyDownload = fetch('/' + early).then((r) => r.arrayBuffer());
						const download =
							key === 'standalone' && digest ? fetch('/sky7.bin').then((r) => r.arrayBuffer()) : null;
						const engine = await import('/' + key + '.mjs');
						const imported = performance.now();
						if (download) {
							const bytes = new Uint8Array(await download);
							const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
							if (Array.from(hash, (n) => n.toString(16).padStart(2, '0')).join('') !== digest)
								throw Error('Bad table');
							await engine.initEphemeris(bytes);
						} else if (key === 'standalone' && !early) {
							const [meta, data, minor] = await Promise.all([
								fetch('/natal.json').then((r) => r.json()),
								fetch('/natal.bin').then((r) => r.arrayBuffer()),
								fetch('/minor.bin').then((r) => r.arrayBuffer())
							]);
							engine.initEphemeris(meta, new Uint8Array(data), new Uint8Array(minor));
						} else await engine.initEphemeris();
						const initialized = performance.now() - begin;
						const chart = engine.buildChart(sample);
						if (chart.points.length !== 21 || chart.cusps.length !== 12 || !chart.aspects.length)
							throw Error('Invalid natal chart');
						const cold = performance.now() - begin;
						const inputs = Array.from({ length: 500 }, (_, i) => ({
							...sample,
							jdUT:
								modern === null
									? 2524230 + ((i * 137 + round * 713) % 73400)
									: modern
										? 2415020.5 + ((i * 137 + round * 713) % 73413) + 0.375
										: (i % 2 ? 2378530 : 2488435) + ((i * 137 + round * 713) % 35000),
							lat: ((i * 31) % 129) - 64,
							lon: ((i * 59) % 360) - 180
						}));
						let sink = 0;
						function timed(count) {
							const start = performance.now();
							for (let i = 0; i < count; i++) {
								const c = engine.buildChart(inputs[i]);
								sink += c.points[12].lon + c.cusps[5] + c.aspects.length + c.points.at(-1).speed;
							}
							return performance.now() - start;
						}
						timed(100);
						const full = timed(inputs.length);
						for (const input of inputs)
							input.settings = { zodiac: 'tropical', node: 'mean', houseSystem: 'placidus' };
						timed(100);
						const standard = timed(inputs.length);
						if (!Number.isFinite(sink)) throw Error('Invalid result');
						return { initialized, cold, afterImport: begin + cold - imported, full, standard };
					},
					{ key, round, modern, digest, early: phase10 && key === 'standalone' ? common : null }
				);
				assert.equal(served, sizes[key].br);
				run.bytes = served;
				runs[key].push(run);
				await page.close();
			}
		results[profile] = runs;
		console.log(profile, runs);
	}
	assert.deepEqual(denied, []);
	writeFileSync(cache + 'natal-browser.json', JSON.stringify(results, null, 2) + '\n');
} finally {
	await browser?.close();
	server.close();
}
