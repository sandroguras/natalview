import { BLOG, ADVANCED_GUIDE } from '$lib/content/guides';
import { addressLocale, isLocale, type Locale } from './locales';

/** Where a tab remembers the language its visitor came to the blog from (sessionStorage: gone with the tab). */
export const CAME_FROM_KEY = 'natalview-came-from';

/**
 * The blog index and some guides are in English only, but its links back to the tools should lead to the visitor's language. An address
 * such as /ru/ is a language nobody chose in the menu, so nothing else remembers it. This reads it from the page that
 * led here (`referrer`); from one guide to the next, and for a visit from elsewhere, it is what the tab remembers.
 */
export function cameFrom(referrer: string, origin: string, remembered: string | null): Locale {
	const known = isLocale(remembered) ? remembered : 'en';
	let from: URL;
	try {
		from = new URL(referrer);
	} catch {
		return known;
	}
	if (from.origin === origin && from.pathname === ADVANCED_GUIDE.path) return 'en';
	if (from.origin === origin && from.pathname.startsWith(ADVANCED_GUIDE.path + '/')) {
		const lang = from.pathname.split('/').at(-1);
		if (isLocale(lang)) return lang;
	}
	if (from.origin !== origin || from.pathname === BLOG.path || from.pathname.startsWith(BLOG.path + '/'))
		return known;
	return addressLocale(undefined, null, from.pathname);
}
