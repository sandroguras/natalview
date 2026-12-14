import { track as vercelTrack } from '@vercel/analytics';

/** Every event the site sends. Listed at run time too, so tests can check what exists. */
export const ANALYTICS_EVENTS = [
	'cast',
	'download_txt',
	'download_png',
	'share_link',
	'share_social',
	'share_native',
	'share_image',
	'share_pair',
	'open_shared',
	'start_own',
	'click_deep_reading',
	'click_tip',
	'click_bot',
	'theme_toggle',
	'calc_mismatch',
	'pair_start',
	'pair_cast',
	'open_shared_pair',
	'tab_switch',
	'reading_request',
	'reading_done',
	'reading_fail',
	'reading_save',
	'vedic_style',
	'sky_on',
	'sky_move',
	'sky_pick',
	'person_save',
	'person_open',
	'question_open',
	'question_example',
	'question_ask',
	'question_done',
	'question_fail',
	'question_limit',
	'map_theme',
	'map_pick',
	'map_city',
	'map_globe'
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

let lang = 'en';
/** The page's language, added to every event (it is not personal data and never travels with birth data). */
export function setAnalyticsLang(locale: string): void {
	lang = locale;
}

const LOOKS_LIKE_BIRTH_DATA = /\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2}/;

/** Sends an analytics event. Props may only carry settings, never birth data. */
export function track(event: AnalyticsEvent, props?: Record<string, string>): void {
	if (props && Object.values(props).some((v) => LOOKS_LIKE_BIRTH_DATA.test(v))) {
		if (import.meta.env.DEV) throw new Error(`analytics: props for "${event}" look like birth data`);
		return;
	}
	if (typeof window === 'undefined' && !import.meta.env.VITEST) return;
	vercelTrack(event, { ...props, lang });
}

/** Removes the part after `#`: share links keep birth data there, and it must never reach analytics. */
export function scrubUrl(url: string): string {
	const i = url.indexOf('#');
	return i < 0 ? url : url.slice(0, i);
}

/**
 * Passed to Vercel Analytics so every page view and event goes out without the fragment. A draft's private preview
 * (src/routes/blog/preview/) is not counted: its address is a secret.
 */
export function beforeSend<T extends { url: string }>(event: T): T | null {
	if (event.url.includes('/blog/preview/')) return null;
	return { ...event, url: scrubUrl(event.url) };
}
