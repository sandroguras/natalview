import { SIZUSTE_GUIDE } from '$lib/content/guides';
import { isLocale, LOCALES } from '$lib/i18n/locales';
import { sizusteGuide, copies } from './article';
import type { PageServerLoad } from './$types';

export const entries = () => LOCALES.map((locale) => ({ lang: locale === 'en' ? '' : locale }));

export const load: PageServerLoad = ({ params }) => {
	const locale = isLocale(params.lang) ? params.lang : 'en';
	return { guide: sizusteGuide(locale), copy: copies[locale], translatedGuide: SIZUSTE_GUIDE };
};
