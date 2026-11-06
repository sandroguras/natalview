import { SITE_URL } from '$lib/site';
import { HREFLANG, LOCALES, localePath, type Locale } from './locales';
import type { Messages } from './index';

export interface Head {
	title: string;
	description: string;
	canonical: string;
	alternates: { hreflang: string; href: string }[];
}

/** Title, description and language links for a page: every language version, and x-default at the root. */
export function headFor(locale: Locale, m: Messages): Head {
	const alternates = LOCALES.map((l) => ({ hreflang: HREFLANG[l], href: SITE_URL + localePath(l) }));
	alternates.push({ hreflang: 'x-default', href: SITE_URL + '/' });
	return { title: m.head.title, description: m.head.description, canonical: SITE_URL + localePath(locale), alternates };
}
