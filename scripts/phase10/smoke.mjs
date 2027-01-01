import { readFileSync, existsSync, readdirSync, realpathSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT_ROOT || '.', 'package.json'))('playwright-core');
const root = realpathSync(readFileSync('.cache/stage10.txt', 'utf8'));
assert(!existsSync(root + '/node_modules/swisseph-wasm'));
process.chdir(root);
const out = '.svelte-kit/output';
for (const file of readdirSync(out, { recursive: true })) {
	assert(!file.includes('swisseph') && !file.includes('sweph/'));
	if (!/\.(js|mjs|html)$/.test(file)) continue;
	const s = readFileSync(out + '/' + file, 'utf8');
	assert(!/swisseph-wasm|swisseph\.wasm|swisseph\.data|swe_calc_ut/.test(s), file);
}
process.env.CHART_API_KEY = randomUUID().repeat(2);
const { preview } = await import(root + '/node_modules/vite/dist/node/index.js');
const server = await preview({ preview: { host: '127.0.0.1', port: 4499, strictPort: true } });
let browser;
try {
	const site = 'http://127.0.0.1:4499';
	for (const year of [1801, 1900, 2000, 2020, 2398]) {
		const response = await fetch(site + '/api/chart', {
			method: 'POST',
			headers: { authorization: 'Bearer ' + process.env.CHART_API_KEY, 'content-type': 'application/json' },
			body: JSON.stringify({
				date: year + '-05-17',
				time: '14:25',
				place: { id: 2950159, name: 'Berlin, Germany', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' },
				lang: 'en'
			})
		});
		assert.equal(response.status, 200);
		const reply = await response.json();
		if (year === 1801 || year === 2398) assert.deepEqual(reply, { status: 'invalid', field: 'date' });
		else assert.equal(reply.status, 'ok');
	}
	console.log('API checks passed');
	browser = await chromium.launch({ channel: 'chrome', headless: true });
	const p = await browser.newPage({ reducedMotion: 'reduce' });
	p.setDefaultTimeout(10000);
	let swiss = 0,
		tables = 0,
		errors = 0;
	p.on('pageerror', () => errors++);
	await p.route('**/*', (r) => {
		const u = new URL(r.request().url());
		if (u.origin !== site) return r.abort();
		if (/sweph|swisseph/.test(u.pathname)) swiss++;
		if (u.pathname.startsWith('/sky-')) tables++;
		return r.continue();
	});
	await p.goto(site + '/#2000-01-01_1200_37,-33,UTC', { waitUntil: 'domcontentloaded' });
	await p.locator('details.returns summary').waitFor();
	assert.equal(tables, 1);
	await p.locator('details.returns summary').click();
	await p.locator('.returns .charts').waitFor();
	const field = p.locator('.returns input[type=date]');
	await field.fill('2250-07-01');
	await field.press('Enter');
	await p.locator('.returns time[datetime^="22"]').first().waitFor();
	await p.locator('.returns .charts').waitFor();
	assert.equal(tables, 2);
	await p.goto(site + '/workspace/', { waitUntil: 'domcontentloaded' });
	await p.frameLocator('iframe[src="/time-explorer.html"]').locator('#notice[hidden]').waitFor({ state: 'attached' });
	assert.equal(errors, 0);
	assert.equal(swiss, 0);
	console.log('Browser checks passed', { swiss, tables, errors });
} finally {
	await browser?.close();
	server.httpServer.closeAllConnections();
	await server.close();
}
