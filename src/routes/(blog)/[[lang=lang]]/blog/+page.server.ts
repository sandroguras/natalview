import { ADVANCED_GUIDE, AI_GUIDE, BLOG, GUIDES, guidePath } from '$lib/content/guides';
import { isLocale, LOCALES } from '$lib/i18n/locales';
import { articles } from './advanced-settings/article';
import { indexCopy } from './indexCopy';
import type { PageServerLoad } from './$types';

export const entries = () => LOCALES.map((locale) => ({ lang: locale === 'en' ? '' : locale }));

export const load: PageServerLoad = ({ params }) => {
	const locale = isLocale(params.lang) ? params.lang : 'en';
	const copy = locale === 'en' ? null : indexCopy[locale];
	const guides = GUIDES.map((g) => {
		const path = guidePath(g, locale);
		const article = g === ADVANCED_GUIDE ? articles[locale] : g;
		if (copy && g === AI_GUIDE)
			return { path, published: g.published, heading: copy.ai, description: null, language: 'en' };
		return {
			path,
			published: g.published,
			heading: article.heading,
			description: article.description,
			language: locale
		};
	});
	return { guides, intro: copy?.intro, translatedGuide: BLOG };
};
