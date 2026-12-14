import { BLOG } from '$lib/content/blog';
import { addressLocale, isLocale, type Locale } from './locales';

/** Where a tab remembers the language its visitor came to the blog from (sessionStorage: gone with the tab). */
export const CAME_FROM_KEY = 'natalview-came-from';

/**
 * The blog is in English only, but its links back to the tools should lead to the visitor's language. An address
 * such as /ru/ is a language nobody chose in the menu, so nothing else remembers it. This reads it from the page that
 * led here (`referrer`); from one article to the next, and for a visit from elsewhere, it is what the tab remembers.
 */
export function cameFrom(referrer: string, origin: string, remembered: string | null): Locale {
	const known = isLocale(remembered) ? remembered : 'en';
	let from: URL;
	try {
		from = new URL(referrer);
	} catch {
		return known;
	}
	if (from.origin !== origin || from.pathname.startsWith(BLOG.path)) return known;
	return addressLocale(undefined, null, from.pathname);
}
