import { SITE_NAME, SITE_URL } from '$lib/site';
import { HREFLANG, LOCALES, pagePath, type Locale, type SitePage } from './locales';
import type { Messages } from './index';

export interface Head {
	title: string;
	description: string;
	canonical: string;
	alternates: { hreflang: string; href: string }[];
	/** Open Graph: what link previews (Telegram, iMessage, Facebook, Threads…) show. */
	og: { siteName: string; locale: string; image: string; description: string };
}

/**
 * Open Graph locale per language. Without og:site_name a preview makes the name up from the domain
 * ("Natalview"), next to "NatalView" in the title.
 */
export const OG_LOCALE: Record<Locale, string> = {
	en: 'en_US',
	ru: 'ru_RU',
	uk: 'uk_UA',
	pl: 'pl_PL',
	ro: 'ro_RO',
	it: 'it_IT',
	es: 'es_ES',
	pt: 'pt_BR',
	fr: 'fr_FR',
	de: 'de_DE',
	tr: 'tr_TR',
	zh: 'zh_CN',
	ja: 'ja_JP'
};

/**
 * Title, description, language links (every language version, and x-default at the English one) and Open Graph
 * for a page.
 */
export function headFor(locale: Locale, m: Messages, page: SitePage = 'home'): Head {
	const alternates = LOCALES.map((l) => ({ hreflang: HREFLANG[l], href: SITE_URL + pagePath(l, page) }));
	alternates.push({ hreflang: 'x-default', href: SITE_URL + pagePath('en', page) });
	const text =
		page === 'vedic'
			? m.vedic.head
			: page === 'astrocartography'
				? m.astro.head
				: page === 'compatibility'
					? m.pair.head
					: m.head;
	return {
		title: text.title,
		description: text.description,
		canonical: SITE_URL + pagePath(locale, page),
		alternates,
		og: {
			siteName: SITE_NAME,
			locale: OG_LOCALE[locale],
			image: `${SITE_URL}/brand/og/${page}-${locale}.jpg`,
			description: text.social
		}
	};
}

/** Which site page a route is (for its title, description and language links): the route's last folder. */
export function sitePageOf(routeId: string | null | undefined): SitePage {
	if (routeId?.endsWith('/vedic')) return 'vedic';
	if (routeId?.endsWith('/astrocartography')) return 'astrocartography';
	if (routeId?.endsWith('/compatibility')) return 'compatibility';
	return 'home';
}
