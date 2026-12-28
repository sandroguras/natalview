import { AI_GUIDE } from '$lib/content/guides';
import { isLocale, LOCALES } from '$lib/i18n/locales';
import { aiGuide, copies } from './article';
import type { PageServerLoad } from './$types';

export const entries = () => LOCALES.map((locale) => ({ lang: locale === 'en' ? '' : locale }));

export const load: PageServerLoad = ({ params }) => {
	const locale = isLocale(params.lang) ? params.lang : 'en';
	return { guide: aiGuide(locale), copy: copies[locale], translatedGuide: AI_GUIDE };
};
