import { describe, expect, it } from 'vitest';
import { sitemapXml } from './sitemap';

describe('sitemapXml', () => {
	const xml = sitemapXml();
	const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

	it('lists the home, compatibility, Vedic, map and About pages in all 13 languages', () => {
		expect(locs).toHaveLength(65);
		expect(locs).toContain('https://natalview.com/about/');
		expect(locs).toContain('https://natalview.com/ja/about/');
		expect(locs).toContain('https://natalview.com/');
		expect(locs).toContain('https://natalview.com/compatibility/');
		expect(locs).toContain('https://natalview.com/ru/compatibility/');
		expect(locs).toContain('https://natalview.com/ja/vedic/');
		expect(locs).toContain('https://natalview.com/astrocartography/');
		expect(locs).toContain('https://natalview.com/uk/astrocartography/');
		expect(new Set(locs).size).toBe(locs.length);
	});
	it('gives each address all its language versions plus x-default', () => {
		const first = xml.split('</url>')[0];
		expect(first.match(/xhtml:link/g)).toHaveLength(14);
		expect(first).toContain('hreflang="pt-BR" href="https://natalview.com/pt/"');
		expect(first).toContain('hreflang="x-default" href="https://natalview.com/"');
	});
	it('leaves out the bot pages, the API and dev pages', () => {
		expect(xml).not.toMatch(/bot-|\/api\/|\/dev\//);
	});
});
