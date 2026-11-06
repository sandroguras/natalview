import { REDIRECT_SCRIPT } from './redirect';
import type { Locale } from './locales';

/**
 * Fills the page shell (src/app.html) for one language: <html lang> (screen readers, CSS uppercase such as
 * Turkish İ) and, on the English root only, the browser-language redirect. A language page is marked
 * "do not translate": the visitor chose that language, and Chrome's automatic translator (on for any
 * language missing from the browser's list) otherwise turns it back into English and rewrites the live page.
 */
export function pageHtml(html: string, locale: Locale): string {
	const en = locale === 'en';
	return html
		.replace('%lang%', locale)
		.replace('%translate%', en ? '' : ' translate="no"')
		.replace('%redirect%', en ? `<script>${REDIRECT_SCRIPT}</script>` : '<meta name="google" content="notranslate">');
}
