import { HREFLANG, type Locale } from '$lib/i18n/locales';
/**
 * The site's articles live under /blog. Translations use the same locale prefix as the chart pages. Their prose is in the page
 * itself; here is what other code needs too (the sitemap, the link under the tools, the tests).
 */
export interface GuidePage {
	translated?: boolean;
	path: `/blog/${string}` | `/${Exclude<Locale, 'en'>}/blog/${string}`;
	/** The page's own heading, also the text of links to an article. */
	heading: string;
	title: string;
	description: string;
	social: string;
	image: string;
}

export interface Guide extends GuidePage {
	/** The day it first went out, YYYY-MM-DD. */
	published: string;
}

export const SIZUSTE_GUIDE: Guide = {
	path: '/blog/sizuste-ephemeris/',
	translated: true,
	heading: 'Why we use Sizuste Ephemeris for birth charts',
	title: 'Why we use Sizuste Ephemeris for birth charts | NatalView',
	description:
		'Sizuste Ephemeris is a free, open-source library anyone can use. See how it helps NatalView find your Moon sign and keep your birth details on your device.',
	social: 'Sizuste Ephemeris is free and open source for everyone. Try changing the time on a chart to see why it matters.',
	image: '/brand/og/sizuste-en.jpg',
	published: '2027-01-01'
};

export const AI_GUIDE: Guide = {
	path: '/blog/birth-chart-chatgpt/',
	translated: true,
	social: 'Copy your chart into ChatGPT or Claude, ask better questions and check the answers with a worked example.',
	image: '/brand/og/birth-chart-chatgpt-en.jpg',
	heading: 'How to give your birth chart to ChatGPT or Claude',
	title: 'Share your birth chart with ChatGPT or Claude | NatalView',
	description:
		'Get your exact birth chart as text, paste it into ChatGPT or Claude and check the answer. With a real example, questions to ask and what to keep private.',
	published: '2026-12-13'
};

export const aiHeadings: Record<Locale, string> = {
	en: AI_GUIDE.heading,
	ru: 'Как передать свою натальную карту в ChatGPT или Claude',
	uk: 'Як передати натальну карту в ChatGPT або Claude',
	pl: 'Jak przekazać swój kosmogram ChatGPT lub Claude',
	ro: 'Cum îi dai harta ta natală lui ChatGPT sau Claude',
	it: 'Come dare il tuo tema natale a ChatGPT o Claude',
	es: 'Cómo pasarle tu carta natal a ChatGPT o Claude',
	pt: 'Como levar seu mapa astral para o ChatGPT ou o Claude',
	fr: 'Comment donner votre thème astral à ChatGPT ou Claude',
	de: 'So gibst du dein Geburtshoroskop an ChatGPT oder Claude',
	tr: 'Doğum haritanızı ChatGPT veya Claude’a nasıl verirsiniz?',
	zh: '如何把本命星盘交给 ChatGPT 或 Claude 解读',
	ja: '出生図をChatGPTやClaudeに読んでもらう方法'
};

export const ADVANCED_GUIDE: Guide = {
	path: '/blog/birth-chart-aspects-orbs-and-asteroids/',
	translated: true,
	heading: 'Custom orbs, aspect toggles and four new asteroids',
	title: 'Custom orbs, aspects and four asteroids | NatalView',
	description:
		'Choose which aspects appear in Natal and Match, set your own orbs and add Ceres, Pallas, Juno or Vesta. See when a 95° angle counts as a square.',
	social: 'Explore custom orbs, choose the aspects in your chart and add Ceres, Pallas, Juno and Vesta.',
	image: '/brand/og/advanced-settings-en.jpg',
	published: '2026-12-28'
};

export function guideSource(guide: GuidePage) {
	return 'src/routes/(blog)' + (guide.translated ? '/[[lang=lang]]' : '') + guide.path + '+page.svelte';
}

export function guidePath(guide: GuidePage, locale: Locale): GuidePage['path'] {
	if (!guide.translated) return guide.path;
	const slug = guide.path.slice(guide.path.indexOf('/blog/') + '/blog/'.length);
	return locale === 'en' ? `/blog/${slug}` : `/${locale}/blog/${slug}`;
}

/** Newest first: the order of the list. */
export const GUIDES: readonly Guide[] = [SIZUSTE_GUIDE, ADVANCED_GUIDE, AI_GUIDE];

/** The list of the guides, "Blog" on the site (the link in the header). */
export const BLOG: GuidePage = {
	path: '/blog/',
	translated: true,
	social: 'Learn how to calculate your birth chart, understand placements and check an AI reading.',
	image: '/brand/og/guides-en.jpg',
	heading: 'Blog',
	title: 'Birth chart guides, settings and AI readings | NatalView',
	description:
		'Learn how to read a birth chart, choose aspects and asteroids, adjust orbs, and check what ChatGPT or Claude says about your chart.'
};

/**
 * The invented person of the guide (3 June 1992, 07:40, Lisbon): what Claude Sonnet 5.5 gave for the chart from memory,
 * with no tools, beside the calculated chart. `wrong` marks another sign, not just another degree.
 */
export const AI_GUIDE_TEST: readonly {
	point: 'Sun' | 'Moon' | 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn' | 'Rising' | 'Midheaven';
	memory: string;
	calculated: string;
	wrong?: boolean;
}[] = [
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
export function articleJsonLd(guide: Guide, site: { name: string; url: string }, locale: Locale = 'en'): string {
	const publisher = { '@type': 'Organization', name: site.name, url: `${site.url}/` };
	return JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'Article',
		headline: guide.heading,
		description: guide.description,
		image: site.url + guide.image,
		datePublished: guide.published,
		inLanguage: HREFLANG[locale],
		mainEntityOfPage: site.url + guide.path,
		author: publisher,
		publisher
	}).replace(/</g, '\\u003c');
}
