/** The site's languages. English is the default and lives at "/"; the others at "/<code>/". */
export const LOCALES = ['en', 'ru', 'uk', 'pl', 'ro', 'it', 'es', 'pt', 'fr', 'de', 'tr', 'zh', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];

export interface LocaleInfo {
	/** The language's name in itself, for the switcher's list. */
	native: string;
	/** Short label shown in the closed switcher. Ukrainian is UA: "UK" would read as the United Kingdom. */
	short: string;
	/** Order of the date field: day.month.year or year.month.day. */
	dateOrder: 'dmy' | 'ymd';
	/** Tag for Intl APIs (dates, country names). */
	intl: string;
}

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
	// en-GB: "10 March 1990", day first like the date field, rather than the US "March 10, 1990".
	en: { native: 'English', short: 'EN', dateOrder: 'dmy', intl: 'en-GB' },
	ru: { native: 'Русский', short: 'RU', dateOrder: 'dmy', intl: 'ru' },
	uk: { native: 'Українська', short: 'UA', dateOrder: 'dmy', intl: 'uk' },
	pl: { native: 'Polski', short: 'PL', dateOrder: 'dmy', intl: 'pl' },
	ro: { native: 'Română', short: 'RO', dateOrder: 'dmy', intl: 'ro' },
	it: { native: 'Italiano', short: 'IT', dateOrder: 'dmy', intl: 'it' },
	es: { native: 'Español', short: 'ES', dateOrder: 'dmy', intl: 'es' },
	pt: { native: 'Português (Brasil)', short: 'PT', dateOrder: 'dmy', intl: 'pt-BR' },
	fr: { native: 'Français', short: 'FR', dateOrder: 'dmy', intl: 'fr' },
	de: { native: 'Deutsch', short: 'DE', dateOrder: 'dmy', intl: 'de' },
	tr: { native: 'Türkçe', short: 'TR', dateOrder: 'dmy', intl: 'tr' },
	zh: { native: '简体中文', short: '中文', dateOrder: 'ymd', intl: 'zh-CN' },
	ja: { native: '日本語', short: '日本語', dateOrder: 'ymd', intl: 'ja' }
};

/** Where a visitor's own language choice is remembered in the browser. */
export const STORAGE_KEY = 'natal-lang';

/** Language tag for hreflang: Brazilian Portuguese and Simplified Chinese are named explicitly. */
export const HREFLANG: Record<Locale, string> = {
	en: 'en',
	ru: 'ru',
	uk: 'uk',
	pl: 'pl',
	ro: 'ro',
	it: 'it',
	es: 'es',
	pt: 'pt-BR',
	fr: 'fr',
	de: 'de',
	tr: 'tr',
	zh: 'zh-Hans',
	ja: 'ja'
};

/** Path of a language's page: English at the root. */
export const localePath = (l: Locale) => (l === 'en' ? '/' : `/${l}/`);

/**
 * The site's pages: the home screen (natal chart), the same screen opened on Compatibility, the Vedic chart and the
 * astrocartography map.
 * Every one exists in every language (the sitemap lists them all).
 */
export const SITE_PAGES = ['home', 'compatibility', 'vedic', 'astrocartography'] as const;
export type SitePage = (typeof SITE_PAGES)[number];

/** Path of a page in a language: the other pages are folders under the language's root. */
export const pagePath = (l: Locale, page: SitePage) => (page === 'home' ? localePath(l) : `${localePath(l)}${page}/`);

export const isLocale = (s: string | null | undefined): s is Locale =>
	!!s && (LOCALES as readonly string[]).includes(s);

/**
 * The language of an address: its `lang` folder, or for an address that matched no page (route id null) its first
 * folder, so /ru/typo/ gets the 404 page in Russian. Anything else is English.
 */
export function addressLocale(lang: string | undefined, routeId: string | null, pathname: string): Locale {
	const code = lang ?? (routeId === null ? pathname.split('/')[1] : undefined);
	return isLocale(code) ? code : 'en';
}

/** Traditional Chinese (Taiwan, Hong Kong, Macau): we only have Simplified, which would be the wrong script. */
const TRADITIONAL_CHINESE = /^zh-(hant|tw|hk|mo)\b/i;

/**
 * The language to show: the visitor's own earlier choice, else the first browser language we support
 * (a regional variant maps to its main language: de-AT → de, pt-PT → pt), else English.
 */
export function pickLocale(browser: readonly string[], stored: string | null): Locale {
	if (isLocale(stored)) return stored;
	// Taiwanese browsers often send "zh-TW, zh": once Traditional is asked for, a later bare "zh" is it too.
	let traditional = false;
	for (const tag of browser) {
		if (TRADITIONAL_CHINESE.test(tag)) traditional = true;
		const main = tag.toLowerCase().split('-')[0];
		if (main === 'zh' && (traditional || TRADITIONAL_CHINESE.test(tag))) continue;
		if (isLocale(main)) return main;
	}
	return 'en';
}
