import { describe, expect, it } from 'vitest';
import { BLOG, GUIDES } from '$lib/content/guides';

/** English only: the blog's list and its guides. */
const ENGLISH = [BLOG, ...GUIDES];
import { sitemapXml } from './sitemap';

describe('sitemapXml', () => {
	const xml = sitemapXml();
	const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
	const entries = xml.split('<url>').slice(1);

	it('lists the home, compatibility, Vedic and map pages in all 13 languages, the blog and each guide once', () => {
		expect(locs).toHaveLength(52 + ENGLISH.length);
		for (const g of ENGLISH)
			expect(locs.filter((l) => l.endsWith(g.path))).toEqual([`https://natalview.com${g.path}`]);
		expect(locs).toContain('https://natalview.com/');
		expect(locs).toContain('https://natalview.com/compatibility/');
		expect(locs).toContain('https://natalview.com/ru/compatibility/');
		expect(locs).toContain('https://natalview.com/ja/vedic/');
		expect(locs).toContain('https://natalview.com/astrocartography/');
		expect(locs).toContain('https://natalview.com/uk/astrocartography/');
		expect(new Set(locs).size).toBe(locs.length);
	});
	it('lists only canonical locations without claiming each build changed every page', () => {
		expect(
			xml.startsWith(
				'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
			)
		).toBe(true);
		expect(entries).toHaveLength(52 + ENGLISH.length);
		expect(xml).not.toContain('<lastmod>');
		for (const e of entries) expect(e).toMatch(/^\n {4}<loc>[^<]+<\/loc>\n {2}<\/url>\n/);
		expect(xml).not.toContain('xhtml');
	});
	it('leaves out the bot pages, the API and dev pages', () => {
		expect(xml).not.toMatch(/bot-|\/api\/|\/dev\//);
	});
});
