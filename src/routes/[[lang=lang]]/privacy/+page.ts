import { error } from '@sveltejs/kit';
import { SITE_PRIVACY, SITE_PRIVACY_LOCALES, type SitePrivacyLocale } from '$lib/content/sitePrivacy';

/** Only English, Russian and Ukrainian are built: English at /privacy/, then /ru/ and /uk/. */
export const entries = () => [{ lang: '' }, { lang: 'ru' }, { lang: 'uk' }];

export function load({ params }) {
	const locale = params.lang ?? 'en';
	if (!(SITE_PRIVACY_LOCALES as readonly string[]).includes(locale)) error(404);
	// The layout leaves out its own head (title, canonical, language links): this page sets its own.
	return { policy: SITE_PRIVACY[locale as SitePrivacyLocale], ownHead: true };
}
