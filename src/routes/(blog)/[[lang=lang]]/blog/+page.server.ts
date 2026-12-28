import { ADVANCED_GUIDE, AI_GUIDE, BLOG, GUIDES } from '$lib/content/guides';
import { isLocale, LOCALES } from '$lib/i18n/locales';
import { advancedGuide } from './advanced-settings/article';
import { aiGuide } from './birth-chart-chatgpt/article';
import { indexCopy } from './indexCopy';
import type { PageServerLoad } from './$types';

export const entries = () => LOCALES.map((locale) => ({ lang: locale === 'en' ? '' : locale }));

export const load: PageServerLoad = ({ params }) => {
	const locale = isLocale(params.lang) ? params.lang : 'en';
	const copy = locale === 'en' ? null : indexCopy[locale];
	const guides = GUIDES.map((g) => {
		const { path, published, heading, description } =
			g === ADVANCED_GUIDE ? advancedGuide(locale) : g === AI_GUIDE ? aiGuide(locale) : g;
		return { path, published, heading, description, language: g.translated ? locale : 'en' };
	});
	return { guides, intro: copy?.intro, translatedGuide: BLOG };
};
