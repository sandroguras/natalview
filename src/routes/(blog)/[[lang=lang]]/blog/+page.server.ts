import { ADVANCED_GUIDE, AI_GUIDE, BLOG, GUIDES, SIZUSTE_GUIDE } from '$lib/content/guides';
import { isLocale, LOCALES } from '$lib/i18n/locales';
import { advancedGuide } from './birth-chart-aspects-orbs-and-asteroids/article';
import { aiGuide } from './birth-chart-chatgpt/article';
import { sizusteGuide } from './sizuste-free-open-source-ephemeris-library/article';
import { indexCopy } from './indexCopy';
import type { PageServerLoad } from './$types';

export const entries = () => LOCALES.map((locale) => ({ lang: locale === 'en' ? '' : locale }));

export const load: PageServerLoad = ({ params }) => {
	const locale = isLocale(params.lang) ? params.lang : 'en';
	const { intro, cardTitle } = indexCopy[locale];
	const guides = GUIDES.map((g) => {
		const { path, published, heading, description } =
			g === SIZUSTE_GUIDE
				? sizusteGuide(locale)
				: g === ADVANCED_GUIDE
					? advancedGuide(locale)
					: g === AI_GUIDE
						? aiGuide(locale)
						: g;
		return { path, published, heading, description, language: g.translated ? locale : 'en' };
	});
	return { guides, intro, cardTitle, translatedGuide: BLOG };
};
