import { networkUrl, type NetworkId } from './social';

/** What a Share-menu button does, decided from the ticks and the device. Pure; the menu carries it out. */
export type ShareTarget = NetworkId | 'instagram' | 'other';
export interface ShareChoice {
	image: boolean;
	text: boolean;
	hide: boolean;
}
export interface ShareEnv {
	/** The browser can hand image files to the system share sheet. */
	fileSheet: boolean;
	/** Touch device (phone or tablet). */
	touch: boolean;
}
export type Picture = 'tall' | 'instagram';
export type ShareAction =
	| { kind: 'compose'; url: string }
	| { kind: 'sheet'; picture: Picture | null; withText: boolean }
	| { kind: 'download'; picture: Picture; copyText: boolean; open: string | null; note: 'saved' | 'savedCopied' | 'instagramDesktop' }
	| { kind: 'disabled'; reason: 'instagramNeedsImage' | 'noSheet' };

export const REDDIT_IMAGE_POST = 'https://www.reddit.com/r/AstrologyCharts/submit?type=IMAGE';
const X_EMPTY_POST = 'https://x.com/intent/post';

export const DEFAULT_CHOICE: ShareChoice = { image: true, text: false, hide: false };

export const SHARE_TARGETS: ShareTarget[] = ['reddit', 'instagram', 'telegram', 'whatsapp', 'x', 'threads', 'facebook', 'other'];

/** Flip one tick; at least one of Image / Text stays on, and "hide" only makes sense with an image. */
export function toggleChoice(c: ShareChoice, key: 'image' | 'text'): ShareChoice {
	const next = { ...c, [key]: !c[key] };
	if (!next.image && !next.text) return c;
	if (!next.image) next.hide = false;
	return next;
}

export function planShare(target: ShareTarget, choice: ShareChoice, env: ShareEnv, url: string, text: string): ShareAction {
	if (!choice.image) {
		if (target === 'instagram') return { kind: 'disabled', reason: 'instagramNeedsImage' };
		if (target === 'other') return { kind: 'sheet', picture: null, withText: true };
		return { kind: 'compose', url: networkUrl(target, url, text) };
	}
	const picture: Picture = target === 'instagram' ? 'instagram' : 'tall';
	if (env.fileSheet && env.touch) return { kind: 'sheet', picture, withText: choice.text };
	if (target === 'other') {
		return env.fileSheet ? { kind: 'sheet', picture, withText: choice.text } : { kind: 'disabled', reason: 'noSheet' };
	}
	const note = target === 'instagram' ? 'instagramDesktop' : choice.text ? 'savedCopied' : 'saved';
	let open: string | null = null;
	if (target === 'reddit') open = REDDIT_IMAGE_POST;
	else if (target === 'x') open = choice.text ? networkUrl('x', url, text) : X_EMPTY_POST;
	else if (target !== 'instagram' && choice.text) open = networkUrl(target, url, text);
	return { kind: 'download', picture, copyText: choice.text, open, note };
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
