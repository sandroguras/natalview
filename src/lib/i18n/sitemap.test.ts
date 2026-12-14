import { describe, expect, it } from 'vitest';
import { ARTICLES, BLOG } from '$lib/content/blog';

/** English only: the blog's list and its articles. */
const ENGLISH = [BLOG, ...ARTICLES];
import { sitemapXml } from './sitemap';

describe('sitemapXml', () => {
	const xml = sitemapXml(new Date('2026-12-01T23:30:00Z'));
	const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
	const entries = xml.split('<url>').slice(1);

	it('lists the home, compatibility, Vedic and map pages in all 13 languages, the blog and each article once', () => {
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
	it('is a plain list: each address with only its loc and the build day as lastmod', () => {
		expect(
			xml.startsWith(
				'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
			)
		).toBe(true);
		expect(entries).toHaveLength(52 + ENGLISH.length);
		expect(entries[0]).toBe(
			'\n    <loc>https://natalview.com/</loc>\n    <lastmod>2026-12-01</lastmod>\n  </url>\n  '
		);
		for (const e of entries)
			expect(e).toMatch(/^\n {4}<loc>[^<]+<\/loc>\n {4}<lastmod>2026-12-01<\/lastmod>\n {2}<\/url>\n/);
		expect(xml).not.toContain('xhtml');
	});
	it('lists the articles from the blog API with the day they last changed', () => {
		const more = sitemapXml(new Date('2026-12-01T23:30:00Z'), [
			{ path: '/blog/a/', published: '2026-12-02' },
			{ path: '/blog/b/', published: '2026-12-02', updated: '2026-12-05' }
		]);
		expect(more).toContain('<loc>https://natalview.com/blog/a/</loc>\n    <lastmod>2026-12-02</lastmod>');
		expect(more).toContain('<loc>https://natalview.com/blog/b/</loc>\n    <lastmod>2026-12-05</lastmod>');
	});
	it('leaves out the bot pages, the API and dev pages', () => {
		expect(xml).not.toMatch(/bot-|\/api\/|\/dev\//);
	});
});
