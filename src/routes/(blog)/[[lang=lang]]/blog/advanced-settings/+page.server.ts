import { ADVANCED_GUIDE, guidePath } from '$lib/content/guides';
import { isLocale, LOCALES } from '$lib/i18n/locales';
import { articles } from './article';
import type { PageServerLoad } from './$types';

export const entries = () => LOCALES.map((locale) => ({ lang: locale === 'en' ? '' : locale }));

export const load: PageServerLoad = ({ params }) => {
	const locale = isLocale(params.lang) ? params.lang : 'en';
	const copy = articles[locale];
	const guide = {
		...ADVANCED_GUIDE,
		path: guidePath(ADVANCED_GUIDE, locale),
		heading: copy.heading,
		title: locale === 'en' ? ADVANCED_GUIDE.title : copy.heading + ' | NatalView',
		description: copy.description,
		social: locale === 'en' ? ADVANCED_GUIDE.social : copy.description,
		image: '/brand/og/advanced-settings-' + locale + '.jpg'
	};
	return { guide, copy, translatedGuide: ADVANCED_GUIDE };
};
