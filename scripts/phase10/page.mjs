import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import assert from 'node:assert/strict';
const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT_ROOT || '.', 'package.json'))('playwright-core');
const roots = {
	phase10: readFileSync('.cache/stage10.txt', 'utf8'),
	swiss: readFileSync('.cache/control9.txt', 'utf8'),
	hybrid: resolve('.cache/hybrid10')
};
const types = {
	'.html': 'text/html',
	'.js': 'text/javascript',
	'.woff2': 'font/woff2',
	'.css': 'text/css',
	'.wasm': 'application/wasm',
	'.json': 'application/json',
	'.svg': 'image/svg+xml',
	'.png': 'image/png'
};
const cache = new Map(),
	results = { phase10: [], swiss: [], hybrid: [] };
let root, bytes, swiss, sky;
const server = createServer((req, res) => {
	const url = new URL(req.url, 'http://localhost');
	const file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
	if (!file.startsWith(root + '/') || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
		res.writeHead(404).end();
		return;
	}
	if (!cache.has(file))
		cache.set(file, brotliCompressSync(readFileSync(file), { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }));
	const data = cache.get(file);
	bytes += data.length;
	if (url.pathname.startsWith('/sweph/')) swiss++;
	if (url.pathname.startsWith('/sky-')) sky++;
	res.writeHead(200, {
		'Content-Type': types[extname(file)] || 'application/octet-stream',
		'Content-Encoding': 'br',
		'Content-Length': data.length,
		'Cache-Control': 'no-store'
	}).end(data);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const site = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
	const keys = Object.keys(roots);
	for (let i = 0; i <= 9; i++) {
		for (const key of keys) {
			root = resolve(roots[key], '.vercel/output/static');
			bytes = swiss = sky = 0;
			const p = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
			let errors = 0;
			p.on('pageerror', () => errors++);
			await p.route('**/*', (r) => (new URL(r.request().url()).origin === site ? r.continue() : r.abort()));
			await p.addInitScript(() => {
				new MutationObserver((_, o) => {
					if (document.querySelector('details.returns summary')) {
						window.readyAt = performance.now();
						o.disconnect();
					}
				}).observe(document, { subtree: true, childList: true });
			});
			await p.goto(site + '/#2000-01-01_1200_37,-33,UTC', { waitUntil: 'domcontentloaded' });
			await p.waitForFunction(() => window.readyAt > 0, null, { timeout: 7000 });
			await p.waitForTimeout(250);
			const readyMs = await p.evaluate(() => window.readyAt);
			await p.close();
			assert.equal(errors, 0);
			assert.equal(swiss, key === 'swiss' ? 2 : 0);
			assert.equal(sky, key === 'phase10' ? 1 : 0);
			if (i) results[key].push({ readyMs, bytes });
		}
		keys.push(keys.shift());
	}
	for (const [key, values] of Object.entries(results))
		console.log(key, ...['readyMs', 'bytes'].map((k) => values.map((v) => v[k]).sort((a, b) => a - b)[4]));
	writeFileSync('.cache/page10.json', JSON.stringify(results, null, 2));
} finally {
	await browser.close();
	server.close();
}
