import { describe, expect, it } from 'vitest';
import { sitemapXml } from './sitemap';
import { LOCALES } from './locales';

const paths = [
	...LOCALES.flatMap((l) => {
		const base = l === 'en' ? '/blog/' : `/${l}/blog/`;
		return [
			base,
			base + 'sizuste-free-open-source-ephemeris-library/',
			base + 'birth-chart-aspects-orbs-and-asteroids/',
			base + 'birth-chart-chatgpt/'
		];
	})
];

describe('sitemapXml', () => {
	const xml = sitemapXml();
	const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
	const entries = xml.split('<url>').slice(1);

	it('lists the home, compatibility, Vedic and map pages in all 13 languages, the blog and each guide once', () => {
		expect(locs).toHaveLength(52 + paths.length);
		for (const path of paths)
			expect(locs.filter((l) => l === 'https://natalview.com' + path)).toEqual([`https://natalview.com${path}`]);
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
		expect(entries).toHaveLength(52 + paths.length);
		expect(xml).not.toContain('<lastmod>');
		for (const e of entries) expect(e).toMatch(/^\n {4}<loc>[^<]+<\/loc>\n {2}<\/url>\n/);
		expect(xml).not.toContain('xhtml');
	});
	it('leaves out the bot pages, the API and dev pages', () => {
		expect(xml).not.toMatch(/bot-|\/api\/|\/dev\//);
	});
});

describe('blog redirects', () => {
	it('adds a trailing slash to the English blog index and articles', async () => {
		const { redirects } = await import('../../../vercel.json');
		expect(redirects).toContainEqual({
			source: '/:path(blog(?:/(?:birth-chart-aspects-orbs-and-asteroids|birth-chart-chatgpt|sizuste-free-open-source-ephemeris-library))?)',
			destination: '/:path/',
			statusCode: 301
		});
	});

	it('redirects the original Sizuste slug to the same language', async () => {
		const { redirects } = await import('../../../vercel.json');
		const languages = LOCALES.filter((l) => l !== 'en').join('|');
		expect(redirects).toContainEqual({
			source: `/:base(blog|(?:${languages})/blog)/sizuste-ephemeris(/)?`,
			destination: '/:base/sizuste-free-open-source-ephemeris-library/',
			statusCode: 308
		});
	});

	it('redirects both old language positions and English directly to the new article', async () => {
		const { redirects } = await import('../../../vercel.json');
		const languages = LOCALES.filter((l) => l !== 'en').join('|');
		expect(redirects).toContainEqual({
			source: `/:base(blog|(?:${languages})/blog)/advanced-settings(/)?`,
			destination: '/:base/birth-chart-aspects-orbs-and-asteroids/',
			statusCode: 308
		});
		expect(redirects).toContainEqual({
			source: `/blog/advanced-settings/:lang(${languages})(/)?`,
			destination: '/:lang/blog/birth-chart-aspects-orbs-and-asteroids/',
			statusCode: 308
		});
	});
});
