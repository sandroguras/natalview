import { CAME_FROM_KEY, cameFrom } from './cameFrom';
import type { Locale } from './locales';

/** On the blog's pages: the language its links to the tools lead to. English until the browser knows better. */
export const visitor = $state<{ locale: Locale }>({ locale: 'en' });

/** In the browser, once per page of the blog. */
export function recallVisitor() {
	let remembered: string | null = null;
	// Blocked site data makes even reading `sessionStorage` throw: then the page that led here decides alone.
	try {
		remembered = sessionStorage.getItem(CAME_FROM_KEY);
	} catch {
		/* nothing remembered */
	}
	visitor.locale = cameFrom(document.referrer, location.origin, remembered);
	try {
		sessionStorage.setItem(CAME_FROM_KEY, visitor.locale);
	} catch {
		/* not remembered */
	}
}
