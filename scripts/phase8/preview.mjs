import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brotliCompressSync, constants } from 'node:zlib';
import assert from 'node:assert/strict';
const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT_ROOT || '.', 'package.json'))('playwright-core');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const phase9 = process.argv.includes('--phase9');
const files = { candidate: phase9 ? '.cache/explorer9.html' : '.cache/explorer8.html', swiss: '.cache/control8.html' };
const results = {};
try {
	for (const [name, path] of Object.entries(files)) {
		const bytes = readFileSync(path);
		if (name === 'candidate')
			for (const marker of ['WebAssembly.instantiate', 'swisseph-wasm', 'swe_calc_ut'])
				assert(!bytes.includes(marker), marker);
		results[name] = {
			raw: bytes.length,
			br6: brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }).length,
			readyMs: []
		};
	}
	for (let i = 0; i < 6; i++)
		for (const name of i % 2 ? ['swiss', 'candidate'] : ['candidate', 'swiss']) {
			const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
			const errors = [];
			page.on('pageerror', (e) => errors.push(e.message.slice(0, 140)));
			await page.route(/^https?:/, (route) => route.abort());
			await page.addInitScript(() => {
				new MutationObserver((_, observer) => {
					if (document.querySelector('#notice')?.hidden) {
						window.readyAt = performance.now();
						observer.disconnect();
					}
				}).observe(document, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
			});
			await page.goto(pathToFileURL(resolve(files[name])).href);
			try {
				await page.waitForFunction(() => window.readyAt > 0, null, { timeout: 10000 });
			} catch (e) {
				console.log(name, errors);
				throw e;
			}
			results[name].readyMs.push(await page.evaluate(() => window.readyAt));
			await page.waitForTimeout(100);
			assert.deepEqual(errors, []);
			await page.close();
		}
	console.log(results);
	writeFileSync(
		phase9 ? '.cache/explorer9-results.json' : '.cache/explorer8-results.json',
		JSON.stringify(results, null, 2)
	);
} finally {
	await browser.close();
}
