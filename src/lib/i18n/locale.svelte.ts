import { setAnalyticsLang } from '$lib/analytics';
import textsEn from '$lib/content/texts/en.json';
import type { PlacementTexts } from '$lib/content/placements';
import en from './messages/en';
import type { Locale } from './locales';
import type { Messages } from './index';

/**
 * The page's language, its interface texts (`m`) and its placement texts. Set once per page by the root
 * layout before anything renders, so a prerendered page is in one language only.
 */
export const i18n = $state<{ locale: Locale; m: Messages; texts: PlacementTexts }>({ locale: 'en', m: en, texts: textsEn });

export function setLocale(locale: Locale, messages: Messages, texts: PlacementTexts) {
	i18n.locale = locale;
	i18n.m = messages;
	i18n.texts = texts;
	setAnalyticsLang(locale);
}
