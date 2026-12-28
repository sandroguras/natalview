import { redirect } from '@sveltejs/kit';
import { isLocale } from '$lib/i18n/locales';
import { ADVANCED_GUIDE, BLOG, guidePath } from '$lib/content/guides';
import type { RequestHandler } from './$types';

export const prerender = false;
export const trailingSlash = 'ignore';

export const GET: RequestHandler = ({ url }) => {
	const slug = url.pathname.slice('/guides/'.length).replace(/\/$/, '');
	const [article, lang = 'en', extra] = slug.split('/');
	if (article === 'advanced-settings' && isLocale(lang) && extra === undefined) {
		redirect(308, guidePath(ADVANCED_GUIDE, lang) + url.search);
	}
	redirect(301, BLOG.path + (slug ? slug + '/' : '') + url.search);
};
