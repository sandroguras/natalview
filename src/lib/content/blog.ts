/**
 * The site's blog: a list at /blog/ and articles in English only, each at its own address under it. They are not site
 * pages (SITE_PAGES): no language versions, so no hreflang and no redirect by browser language. There are two kinds of
 * article. Those in the code have their prose in their page, and here what other code needs too (the list, the sitemap,
 * the link under the tools, the tests). The others come through the blog API (src/lib/server/blog/).
 */
export interface BlogPage {
	path: '/blog/' | `/blog/${string}/`;
	/** The page's own heading, also the text of links to an article. */
	heading: string;
	title: string;
	description: string;
}

/** The tags an article can have, in the order the list offers them. */
export const TAGS = ['AI', 'Birth chart', 'Match', 'Vedic', 'Map'] as const;
export type Tag = (typeof TAGS)[number];

/** The owner's own picture for an article, 3:2. It also goes with the link when someone shares the article. */
export interface Picture {
	/** A JPEG in `static/`, or one that came through the blog API. JPEG, since not every app that shows link previews reads WebP. */
	src: `/${string}.jpg`;
	width: number;
	height: number;
	/** What it shows, for those who can't see it. */
	alt: string;
}

export interface Article extends BlogPage {
	/** The day it first went out, YYYY-MM-DD. */
	published: string;
	/** The day of the last correction, if there was one. */
	updated?: string;
	/** At least one. */
	tags: readonly [Tag, ...Tag[]];
	/** Reading time (a test keeps it true to the text). */
	minutes: number;
	/** Stays on top of the blog whatever comes after it. With none pinned, the newest is on top. */
	pinned?: true;
	picture?: Picture;
}

export const AI_GUIDE: Article = {
	path: '/blog/birth-chart-chatgpt/',
	heading: 'How to give your birth chart to ChatGPT or Claude',
	title: 'How to give your birth chart to ChatGPT or Claude | NatalView',
	description:
		'Get your exact birth chart as text, paste it into ChatGPT or Claude and check the answer. With a real example, questions to ask and what to keep private.',
	published: '2026-12-13',
	tags: ['AI', 'Birth chart'],
	minutes: 5
};

/** The articles in the code, newest first: the order of the list. */
export const ARTICLES: readonly Article[] = [AI_GUIDE];

/** The list of the articles (the link in the header and the footer). */
export const BLOG: BlogPage = {
	path: '/blog/',
	heading: 'Blog',
	title: 'Blog: guides to your birth chart | NatalView',
	description:
		'Plain guides to birth charts: how to get an exact chart, what to ask ChatGPT or Claude about it, and how to check the answer.'
};

/** The article on top of the list: the pinned one, or else the newest. `articles` is newest first. */
export const topArticle = (articles: readonly Article[]): Article | undefined =>
	articles.find((a) => a.pinned) ?? articles[0];

/** The tags in use, in their own order. */
export const tagsOf = (articles: readonly Article[]): Tag[] =>
	TAGS.filter((t) => articles.some((a) => a.tags.includes(t)));

/** The rows under the top article: all the others, or every article with the chosen tag, the top one included. */
export function rowsFor(articles: readonly Article[], tag: Tag | null): Article[] {
	const top = topArticle(articles);
	return articles.filter((a) => (tag ? a.tags.includes(tag) : a !== top));
}

/** A tag as the part after "#" in the blog's address, so a link can open the list at it. */
export const tagHash = (tag: Tag): string => `#${tag.toLowerCase().replaceAll(' ', '-')}`;
export const tagFromHash = (hash: string): Tag | null => TAGS.find((t) => tagHash(t) === hash) ?? null;

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
/** "13 December 2026" */
export const articleDay = (day: string): string => DAY.format(new Date(day));

/**
 * The invented person of the guide (3 June 1992, 07:40, Lisbon): what Claude Sonnet 5.5 gave for the chart from memory,
 * with no tools, beside the calculated chart. `wrong` marks another sign, not just another degree.
 */
export const AI_GUIDE_TEST: readonly { point: string; memory: string; calculated: string; wrong?: boolean }[] = [
	{ point: 'Sun', memory: '13° Gemini', calculated: '13° Gemini' },
	{ point: 'Moon', memory: '10° Cancer', calculated: '11° Cancer' },
	{ point: 'Mercury', memory: '20° Gemini', calculated: '16° Gemini' },
	{ point: 'Venus', memory: '6° Taurus', calculated: '10° Gemini', wrong: true },
	{ point: 'Mars', memory: '20° Cancer', calculated: '22° Aries', wrong: true },
	{ point: 'Jupiter', memory: '22° Leo', calculated: '6° Virgo', wrong: true },
	{ point: 'Saturn', memory: '14° Aquarius', calculated: '18° Aquarius' },
	{ point: 'Rising', memory: '18° Gemini', calculated: '3° Cancer', wrong: true },
	{ point: 'Midheaven', memory: '25° Aquarius', calculated: '11° Pisces', wrong: true }
];

/**
 * Part of the same person's "Text for AI" file, shortened ("..." where most of a list is left out). A test keeps it
 * true to the real one.
 */
export const AI_GUIDE_SAMPLE = `NATAL CHART
Birth time: known
Settings: tropical zodiac, Placidus houses, mean node

PLANETS AND POINTS
Sun       12°56' Gemini       house 12
Moon      11°16' Cancer       house 1
Mercury   16°09' Gemini       house 12
Venus     10°06' Gemini       house 12
Mars      21°32' Aries        house 11
...
ASC 2°52' Cancer | MC 11°22' Pisces

ASPECTS (orb)
Sun conjunction Venus (2°49', applying)
Moon trine MC (0°05', separating)
...`;

/** Article structured data (schema.org), ready to sit inside a script tag: "<" is escaped, as in faqJsonLd. */
export function articleJsonLd(article: Article, site: { name: string; url: string }): string {
	const publisher = { '@type': 'Organization', name: site.name, url: `${site.url}/` };
	return JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'Article',
		headline: article.heading,
		description: article.description,
		image: site.url + (article.picture?.src ?? '/brand/og.jpg'),
		datePublished: article.published,
		dateModified: article.updated,
		inLanguage: 'en',
		mainEntityOfPage: site.url + article.path,
		author: publisher,
		publisher
	}).replace(/</g, '\\u003c');
}
