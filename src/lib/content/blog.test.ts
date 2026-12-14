import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { buildAiText } from '$lib/export/aiText';
import en from '$lib/i18n/messages/en';
import { GET as oldBlog } from '../../routes/guides/+server';
import { GET as oldGuide } from '../../routes/guides/birth-chart-chatgpt/+server';
import {
	AI_GUIDE,
	AI_GUIDE_SAMPLE,
	AI_GUIDE_TEST,
	ARTICLES,
	BLOG,
	TAGS,
	articleDay,
	articleJsonLd,
	rowsFor,
	tagFromHash,
	tagHash,
	tagsOf,
	topArticle,
	type Article
} from './blog';

/** The file a reader gets for the guide's invented person: Lisbon as picked from the site's own list, default settings. */
let file: string[];
beforeAll(async () => {
	await initEphemeris();
	const { rows }: { rows: [number, string, string, string, number, number][] } = JSON.parse(
		readFileSync('static/data/places/006c.json', 'utf8')
	);
	const [, , , , lat, lon] = rows.find(([id]) => id === 2267057)!;
	const jdUT = julianDayUT(1992, 6, 3, 6 + 40 / 60);
	const chart = buildChart({ jdUT, lat, lon, timeKnown: true, settings: DEFAULT_SETTINGS });
	file = buildAiText(chart, { time: '07:40' }, 'personality', en).split('\n');
});

describe('the blog', () => {
	for (const g of [BLOG, ...ARTICLES]) {
		it(`${g.path} has a page, and a title and description that fit in search results`, () => {
			expect(existsSync(`src/routes${g.path}+page.svelte`)).toBe(true);
			expect(g.title.length).toBeLessThanOrEqual(65);
			expect(g.description.length).toBeLessThanOrEqual(160);
		});
	}
	it('lists the newest first, each with the day it came out', () => {
		const days = ARTICLES.map((g) => g.published);
		for (const d of days) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		expect([...days].sort().reverse()).toEqual(days);
	});
	it('gives search engines the article, with no text able to close the script tag', () => {
		const json = articleJsonLd({ ...AI_GUIDE, heading: 'A </script> b' }, { name: 'S', url: 'https://s.test' });
		expect(json).not.toContain('<');
		expect(JSON.parse(json)).toMatchObject({
			'@type': 'Article',
			headline: 'A </script> b',
			mainEntityOfPage: 'https://s.test/blog/birth-chart-chatgpt/',
			image: 'https://s.test/brand/og.jpg'
		});
		const picture = { src: '/blog/x.jpg', width: 1200, height: 800, alt: 'X' } as const;
		expect(JSON.parse(articleJsonLd({ ...AI_GUIDE, picture }, { name: 'S', url: 'https://s.test' })).image).toBe(
			'https://s.test/blog/x.jpg'
		);
	});
	it('tells search engines when an article was corrected, and nothing when it never was', () => {
		const site = { name: 'S', url: 'https://s.test' };
		expect(JSON.parse(articleJsonLd({ ...AI_GUIDE, updated: '2026-12-20' }, site)).dateModified).toBe('2026-12-20');
		expect(articleJsonLd(AI_GUIDE, site)).not.toContain('dateModified');
	});
	for (const a of ARTICLES) {
		it(`${a.path} says how long it takes to read, at 200 words a minute`, () => {
			const words = readFileSync(`src/routes${a.path}+page.svelte`, 'utf8')
				.replace(/<(script|style|svelte:head)[\s\S]*?<\/\1>/g, '')
				.replace(/<[^>]+>|\{[^{}]*\}/g, ' ')
				.trim()
				.split(/\s+/).length;
			expect(a.minutes).toBe(Math.max(1, Math.round(words / 200)));
		});
		it(`${a.path} has its picture in static/, if it has one`, () => {
			if (a.picture) expect(existsSync(`static${a.picture.src}`)).toBe(true);
		});
	}
	it('pins one article at most', () => {
		expect(ARTICLES.filter((a) => a.pinned).length).toBeLessThanOrEqual(1);
	});
	it('forwards the two addresses of before 14 December 2026', () => {
		expect(() => oldBlog({} as never)).toThrow(expect.objectContaining({ status: 308, location: BLOG.path }));
		expect(() => oldGuide({} as never)).toThrow(expect.objectContaining({ status: 308, location: AI_GUIDE.path }));
	});
});

describe('the list of articles', () => {
	const article = (name: string, tags: Article['tags'], pinned?: true): Article => ({
		...AI_GUIDE,
		path: `/blog/${name}/`,
		tags,
		pinned
	});
	const newest = article('newest', ['Map']);
	const middle = article('middle', ['Vedic', 'Birth chart'], true);
	const oldest = article('oldest', ['Birth chart']);
	const unpinned = { ...middle, pinned: undefined };

	it('has the pinned article on top, and the newest when none is pinned', () => {
		expect(topArticle([newest, middle, oldest])).toBe(middle);
		expect(topArticle([newest, unpinned, oldest])).toBe(newest);
		expect(topArticle([])).toBeUndefined();
	});
	it('lists the others under it, newest first', () => {
		expect(rowsFor([newest, middle, oldest], null)).toEqual([newest, oldest]);
		expect(rowsFor([newest, unpinned, oldest], null)).toEqual([unpinned, oldest]);
		expect(rowsFor([newest], null)).toEqual([]);
	});
	it('lists every article with the chosen tag, the one on top too', () => {
		expect(rowsFor([newest, middle, oldest], 'Birth chart')).toEqual([middle, oldest]);
		expect(rowsFor([newest, middle, oldest], 'Map')).toEqual([newest]);
	});
	it('offers only the tags in use, in their own order', () => {
		expect(tagsOf([newest, middle, oldest])).toEqual(['Birth chart', 'Vedic', 'Map']);
	});
	it('finds a tag again by its address, and nothing by another', () => {
		expect(tagHash('Birth chart')).toBe('#birth-chart');
		for (const t of TAGS) expect(tagFromHash(tagHash(t))).toBe(t);
		expect(tagFromHash('')).toBeNull();
		expect(tagFromHash('#cooking')).toBeNull();
	});
	it('writes the day out', () => {
		expect(articleDay('2026-12-13')).toBe('13 December 2026');
	});
});

describe('the birth chart and AI guide', () => {
	it('shows lines of the real file, in their order', () => {
		let at = -1;
		for (const line of AI_GUIDE_SAMPLE.split('\n').filter((l) => l && l !== '...')) {
			at = file.indexOf(line, at + 1);
			expect(at, line).toBeGreaterThan(-1);
		}
	});
	it('compares with the calculated chart, rounded to whole degrees', () => {
		const rounded = (name: string) => {
			const found = file.join('\n').match(new RegExp(`(?:^|\\| )${name} +(\\d+)°(\\d+)' (\\w+)`, 'm'))!;
			return `${Math.round(+found[1] + +found[2] / 60)}° ${found[3]}`;
		};
		const inFile: Record<string, string> = { Rising: 'ASC', Midheaven: 'MC' };
		for (const row of AI_GUIDE_TEST) {
			expect(row.calculated, row.point).toBe(rounded(inFile[row.point] ?? row.point));
			const sign = (v: string) => v.split(' ')[1];
			expect(!!row.wrong, row.point).toBe(sign(row.memory) !== sign(row.calculated));
		}
		expect(AI_GUIDE_TEST.filter((r) => r.wrong)).toHaveLength(5);
	});
});
