import { LOCALES, STORAGE_KEY, pickLocale } from './locales';

/**
 * Where the root page should send a visitor before it paints: the page in their language, keeping the
 * query and the chart after "#". Null to stay. Language pages never redirect, so there are no loops.
 */
export function redirectTarget(pathname: string, hash: string, browser: readonly string[], stored: string | null, search = ''): string | null {
	if (pathname !== '/') return null;
	const locale = pickLocale(browser, stored);
	return locale === 'en' ? null : `/${locale}/${search}${hash}`;
}

/**
 * The same logic as a self-contained script, inlined at the top of the root page's <head> so the redirect
 * happens before anything shows (no flash of English). Kept equal to redirectTarget by a test.
 */
export const REDIRECT_SCRIPT = `(function () {
	if (location.pathname !== '/') return;
	var L = ${JSON.stringify([...LOCALES]).replace(/"/g, "'")};
	var stored = null;
	try { stored = localStorage.getItem('${STORAGE_KEY}'); } catch (e) {}
	var pick = 'en';
	if (stored && L.indexOf(stored) >= 0) pick = stored;
	else {
		var tags = navigator.languages || [navigator.language || ''], traditional = false;
		for (var i = 0; i < tags.length; i++) {
			var t = String(tags[i]);
			if (/^zh-(hant|tw|hk|mo)\\b/i.test(t)) traditional = true;
			var main = t.toLowerCase().split('-')[0];
			if (main === 'zh' && traditional) continue;
			if (L.indexOf(main) >= 0) { pick = main; break; }
		}
	}
	if (pick !== 'en') location.replace('/' + pick + '/' + location.search + location.hash);
})();`;
