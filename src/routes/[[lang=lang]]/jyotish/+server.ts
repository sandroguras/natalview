import { redirect } from '@sveltejs/kit';
import { LOCALES, isLocale, pagePath } from '$lib/i18n/locales';
import type { RequestHandler } from './$types';

// "Jyotish" is the name many visitors search for: the address leads to the Vedic page in the same language.
export const prerender = true;
export const trailingSlash = 'always';

export const entries = () => [{ lang: '' }, ...LOCALES.filter((l) => l !== 'en').map((lang) => ({ lang }))];

export const GET: RequestHandler = ({ params }) => {
	redirect(308, pagePath(isLocale(params.lang) ? params.lang : 'en', 'vedic'));
};
