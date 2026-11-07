import { networkUrl, type NetworkId } from './social';

/**
 * What the Share menu does, decided from the ticks and the device. Pure; the menu carries it out.
 *
 * The menu shows every network people look for (they recognise their network, not a generic button). On a
 * phone a picture reaches an app only through the system share sheet; on a computer no browser passes a
 * picture to a network, so it is downloaded and the network opened to drop it in. See planShare.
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
/** The icons in the Share menu: every network people look for, then the system's own list. */
export type ShareTarget = 'instagram' | NetworkId | 'other';
export const SHARE_TARGETS: ShareTarget[] = ['instagram', 'telegram', 'whatsapp', 'reddit', 'x', 'facebook', 'threads', 'other'];

export type ShareAction =
	/** The system share sheet (on a phone it lists every app): the picture and, when ticked, the text. */
	| { kind: 'sheet'; picture: Format | null; withText: boolean }
	/** The network's own share page or app, text and link filled in (Text only). */
	| { kind: 'compose'; url: string }
	/** A computer: the picture goes to the clipboard to paste into the post (⌘V), the network opens (with the text
	 *  in its link where it takes one). Nothing is downloaded, unless the browser can't copy a picture. */
	| { kind: 'paste'; picture: Format; open: string }
	/** Instagram on a computer takes no pasted picture: download the 4:5 one, copy the text, open Instagram. */
	| { kind: 'download'; picture: Format; copyText: boolean; open: string }
	| { kind: 'disabled'; reason: 'instagramNeedsImage' };

/** Reddit's own new-post page: the visitor picks any community there (it lists theirs first). */
export const REDDIT_SUBMIT = 'https://www.reddit.com/submit?type=IMAGE';
/** On a computer, where each network's picture goes: a page with a box to drop it into. */
export const DESKTOP_PAGES: Record<Exclude<ShareTarget, 'other'>, string> = {
	instagram: 'https://www.instagram.com/',
	telegram: 'https://web.telegram.org/',
	whatsapp: 'https://web.whatsapp.com/',
	reddit: REDDIT_SUBMIT,
	x: 'https://x.com/intent/post',
	facebook: 'https://www.facebook.com/',
	threads: 'https://www.threads.com/intent/post'
};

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

/**
 * What one icon does. On a phone a picture can only reach an app through the system sheet, so every network
 * opens it (the menu says so); Instagram always gets the 4:5 picture. With Text only the networks open their
 * own app or page directly. On a computer the picture goes to the clipboard and the network opens, its text
 * already in the post where the network takes text from a link (the clipboard holds only one thing).
 * The chart link travels only when Text is ticked.
 */
export function planShare(target: ShareTarget, choice: ShareChoice, mode: ShareMode, url: string, text: string): ShareAction {
	if (!choice.image) {
		if (target === 'instagram') return { kind: 'disabled', reason: 'instagramNeedsImage' };
		if (target === 'other') return { kind: 'sheet', picture: null, withText: true };
		return { kind: 'compose', url: networkUrl(target, url, text) };
	}
	const picture: Format = target === 'instagram' ? 'instagram' : choice.format;
	if (mode === 'sheet' || target === 'other') return { kind: 'sheet', picture, withText: choice.text };
	if (target === 'instagram') return { kind: 'download', picture, copyText: choice.text, open: DESKTOP_PAGES.instagram };
	return { kind: 'paste', picture, open: choice.text ? withText(target, url, text) : DESKTOP_PAGES[target] };
}

/** The network's post page with the text and link in it; Facebook takes none, so its plain page. */
function withText(target: NetworkId, url: string, text: string): string {
	if (target === 'facebook') return DESKTOP_PAGES.facebook;
	// An image post with the text as its title (Reddit's link-post page would drop the picture).
	if (target === 'reddit') return `${REDDIT_SUBMIT}&${new URLSearchParams({ title: `${text} ${url}` })}`;
	return networkUrl(target, url, text);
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
