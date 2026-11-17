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
	'theme_toggle',
	'calc_mismatch',
	'pair_start',
	'pair_cast',
	'open_shared_pair',
	'tab_switch',
	'reading_request',
	'reading_done',
	'reading_fail',
	/** A reading the account turned away: reason is sign_in, plan or limit. */
	'reading_gate',
	'reading_save',
	'vedic_style',
	'sky_on',
	'sky_move',
	'sky_pick',
	'person_save',
	'person_open',
	// The account. Never with an email address or anything else about the person.
	'sign_in_start',
	'sign_in_code_sent',
	'sign_in_done',
	'sign_out',
	'account_delete',
	// The monthly plan. Only where the offer was, never who.
	'plan_offer',
	'checkout_start',
	'checkout_done',
	'portal_open'
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

let lang = 'en';
/** The page's language, added to every event (it is not personal data and never travels with birth data). */
export function setAnalyticsLang(locale: string): void {
	lang = locale;
}

const LOOKS_LIKE_BIRTH_DATA = /\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2}/;
/** An email address, or anything with an @ in it: never sent, whatever the event. */
const LOOKS_LIKE_EMAIL = /@/;

/** Sends an analytics event. Props may only carry settings, never birth data or an email address. */
export function track(event: AnalyticsEvent, props?: Record<string, string>): void {
	if (props && Object.values(props).some((v) => LOOKS_LIKE_BIRTH_DATA.test(v) || LOOKS_LIKE_EMAIL.test(v))) {
		if (import.meta.env.DEV) throw new Error(`analytics: props for "${event}" look like birth data or an email address`);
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

/** Passed to Vercel Analytics so every page view and event goes out without the fragment. */
export function beforeSend<T extends { url: string }>(event: T): T {
	return { ...event, url: scrubUrl(event.url) };
}
