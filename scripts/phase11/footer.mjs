import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { LOCALES } from '../../src/lib/i18n/locales.ts';
import { preview } from 'vite';
const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT_ROOT || '.', 'package.json'))('playwright-core');
const server = await preview({ preview: { host: '127.0.0.1', port: 4498, strictPort: true } });
const site = 'http://127.0.0.1:4498';
const browser = await chromium.launch({ channel: 'chrome' });
try {
	for (const [width, colorScheme] of [
		[320, 'dark'],
		[390, 'light'],
		[1440, 'dark'],
		[1280, 'light']
	]) {
		const p = await browser.newPage({ viewport: { width, height: 850 }, colorScheme, reducedMotion: 'reduce' });
		p.setDefaultTimeout(5000);
		await p.route('**/*', (r) => (new URL(r.request().url()).origin === site ? r.continue() : r.abort()));
		const link = p.locator('footer a[href="https://github.com/sandroguras/sizuste-ephemeris"]');
		const check = async () => {
			await link.waitFor();
			await p.evaluate(() => document.fonts.ready);
			const ok = await link.evaluate((a) => {
				const r = a.getBoundingClientRect();
				return (
					r.height >= 44 &&
					r.left >= 0 &&
					r.right <= innerWidth &&
					a.innerText.includes('Sizuste Ephemeris') &&
					a.scrollWidth <= a.clientWidth + 1
				);
			});
			assert(ok, p.url());
			await link.focus();
			await p.keyboard.press('Tab');
			await p.keyboard.press('Shift+Tab');
			assert(await link.evaluate((el) => el === document.activeElement && el.matches(':focus-visible')));
		};
		for (const lang of width === 320 ? LOCALES : ['en', 'uk']) {
			const base = site + (lang === 'en' ? '/' : '/' + lang + '/');
			await p.goto(base);
			await check();
			if (lang !== 'uk' && lang !== 'en') continue;
			const tabs = p.locator('.tabs [role=tab]');
			await tabs.nth(1).click();
			await check();
			await tabs.first().click();
			await check();
			for (const route of ['vedic/', 'astrocartography/']) {
				await p.goto(base + route);
				await check();
			}
		}
		await p.close();
		console.log(width, colorScheme, 'passed');
	}
} finally {
	await browser.close();
	server.httpServer.closeAllConnections();
	await server.close();
}
