import { networkUrl } from './social';

/**
 * What the Share menu does, decided from the ticks and the device. Pure; the menu carries it out.
 *
 * On a phone every network sits in the system share sheet, so the menu has one Share button that opens it.
 * On a computer no browser passes a picture to a network, so the menu downloads it and opens the network's
 * new-post page, for the two networks where that page is useful: Reddit and X.
 */
export type Format = 'tall' | 'instagram';
export interface ShareChoice {
	image: boolean;
	text: boolean;
	hide: boolean;
	/** The tall picture (wheel and table) or the 4:5 one Instagram's feed shows uncropped. */
	format: Format;
}
export interface ShareEnv {
	/** The browser can hand image files to the system share sheet. */
	fileSheet: boolean;
	/** Touch device (phone or tablet). */
	touch: boolean;
}
export type ShareMode = 'sheet' | 'desktop';
export type DesktopTarget = 'reddit' | 'x';
export interface SheetPlan {
	picture: Format | null;
	withText: boolean;
}
export interface DesktopPlan {
	/** The picture to download first, if any. */
	picture: Format | null;
	/** Copy the text and link too (Reddit's new-post page takes no text from a link). */
	copyText: boolean;
	open: string;
	note: 'saved' | 'savedCopied' | null;
}

/** Reddit's own new-post page: the visitor picks any community there (it lists theirs first). */
export const REDDIT_SUBMIT = 'https://www.reddit.com/submit?type=IMAGE';
export const X_EMPTY_POST = 'https://x.com/intent/post';

export const DEFAULT_CHOICE: ShareChoice = { image: true, text: false, hide: false, format: 'tall' };

/** Flip one tick; at least one of Image / Text stays on, and "hide" only makes sense with an image. */
export function toggleChoice(c: ShareChoice, key: 'image' | 'text'): ShareChoice {
	const next = { ...c, [key]: !c[key] };
	if (!next.image && !next.text) return c;
	if (!next.image) next.hide = false;
	return next;
}

/** Desktop Safari and Chrome on Windows can share files too, but their sheets have no Reddit or Instagram. */
export const shareMode = (env: ShareEnv): ShareMode => (env.fileSheet && env.touch ? 'sheet' : 'desktop');

export function planSheet(choice: ShareChoice): SheetPlan {
	return { picture: choice.image ? choice.format : null, withText: choice.text };
}

/** The chart link travels only when Text is ticked. */
export function planDesktop(target: DesktopTarget, choice: ShareChoice, url: string, text: string): DesktopPlan {
	const picture = choice.image ? choice.format : null;
	if (target === 'x') {
		return { picture, copyText: false, open: choice.text ? networkUrl('x', url, text) : X_EMPTY_POST, note: picture ? 'saved' : null };
	}
	if (!picture) return { picture: null, copyText: false, open: networkUrl('reddit', url, text), note: null };
	return { picture, copyText: choice.text, open: REDDIT_SUBMIT, note: choice.text ? 'savedCopied' : 'saved' };
}

/** Browser only; safe to import during prerender, returns "no" answers there. */
export function shareEnv(): ShareEnv {
	if (typeof navigator === 'undefined' || typeof window === 'undefined') return { fileSheet: false, touch: false };
	let fileSheet = false;
	try {
		fileSheet = navigator.canShare?.({ files: [new File([''], 'x.jpg', { type: 'image/jpeg' })] }) === true;
	} catch {
		fileSheet = false;
	}
	const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
	return { fileSheet, touch };
}
