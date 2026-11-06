import en from './messages/en';
import type { Locale } from './locales';
import type { Messages } from './index';

/**
 * The page's language and its texts. Set once per page by the root layout, before anything renders,
 * so a prerendered page is in one language only.
 */
export const i18n = $state<{ locale: Locale; m: Messages }>({ locale: 'en', m: en });

export function setLocale(locale: Locale, messages: Messages) {
	i18n.locale = locale;
	i18n.m = messages;
}
