import { SITE_NAME, SITE_URL } from '$lib/site';
import { HREFLANG, LOCALES, localePath, type Locale } from './locales';
import type { Messages } from './index';

export interface Head {
	title: string;
	description: string;
	canonical: string;
	alternates: { hreflang: string; href: string }[];
	/** Open Graph: what link previews (Telegram, iMessage, Facebook, Threads…) show. */
	og: { siteName: string; locale: string };
}

/**
 * Open Graph locale per language. Without og:site_name a preview makes the name up from the domain
 * ("Natalview"), next to "NatalView" in the title.
 */
const OG_LOCALE: Record<Locale, string> = {
	en: 'en_US', ru: 'ru_RU', uk: 'uk_UA', pl: 'pl_PL', ro: 'ro_RO', it: 'it_IT', es: 'es_ES', pt: 'pt_BR', fr: 'fr_FR', de: 'de_DE', tr: 'tr_TR', zh: 'zh_CN', ja: 'ja_JP'
};

/** Title, description, language links (every language version, and x-default at the root) and Open Graph for a page. */
export function headFor(locale: Locale, m: Messages): Head {
	const alternates = LOCALES.map((l) => ({ hreflang: HREFLANG[l], href: SITE_URL + localePath(l) }));
	alternates.push({ hreflang: 'x-default', href: SITE_URL + '/' });
	return {
		title: m.head.title,
		description: m.head.description,
		canonical: SITE_URL + localePath(locale),
		alternates,
		og: { siteName: SITE_NAME, locale: OG_LOCALE[locale] }
	};
}
