import { error } from '@sveltejs/kit';
import { SITE_TERMS, SITE_TERMS_LOCALES, type SiteTermsLocale } from '$lib/content/siteTerms';

/** Only English, Russian and Ukrainian are built: English at /terms/, then /ru/ and /uk/. */
export const entries = () => [{ lang: '' }, { lang: 'ru' }, { lang: 'uk' }];

export function load({ params }) {
	const locale = params.lang ?? 'en';
	if (!(SITE_TERMS_LOCALES as readonly string[]).includes(locale)) error(404);
	// The layout leaves out its own head (title, canonical, language links): this page sets its own.
	return { terms: SITE_TERMS[locale as SiteTermsLocale], ownHead: true };
}
