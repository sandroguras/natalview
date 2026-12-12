import { networkUrl, type NetworkId } from './social';

/**
 * What the Share menu does, decided from the picture format and the device. Pure; the menu carries it out.
 *
 * Sharing always hands over the picture, plus the chart link wherever the network takes one. The menu shows every
 * network people look for (they recognise their network, not a generic button). On a phone a picture reaches an app
 * only through the system share sheet; on a computer no browser passes a picture to a network, so it goes to the
 * clipboard and the network opens to paste it in. See planShare.
 */
/** The tall picture (wheel and table) or the 4:5 one Instagram's feed shows uncropped. */
export type Format = 'tall' | 'instagram';
export interface ShareEnv {
	/** The browser can hand image files to the system share sheet. */
	fileSheet: boolean;
	/** Touch device (phone or tablet). */
	touch: boolean;
}
export type ShareMode = 'sheet' | 'desktop';
/** The icons in the Share menu: every network people look for, then the system's own list. */
export type ShareTarget = 'instagram' | NetworkId | 'other';
export const SHARE_TARGETS: ShareTarget[] = [
	'instagram',
	'telegram',
	'whatsapp',
	'reddit',
	'x',
	'facebook',
	'threads',
	'other'
];

export type ShareAction =
	/** The system share sheet (on a phone it lists every app): the picture and, where it helps, the chart link. */
	| { kind: 'sheet'; picture: Format; link: string | null }
	/** A computer: the picture goes to the clipboard to paste into the post (⌘V), the network opens (with the link
	 *  in its post where it takes one). Nothing is downloaded, unless the browser can't copy a picture. */
	| { kind: 'paste'; picture: Format; open: string }
	/** Instagram on a computer takes no pasted picture: download the 4:5 one, open Instagram. */
	| { kind: 'download'; picture: Format; open: string };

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

/** Desktop Safari and Chrome on Windows can share files too, but their sheets have no Reddit or Instagram. */
export const shareMode = (env: ShareEnv): ShareMode => (env.fileSheet && env.touch ? 'sheet' : 'desktop');

/**
 * What one icon does with this picture format on this device. On a phone every network opens the system sheet
 * (the menu says so) with the picture and the chart link. Instagram always gets the 4:5 picture and never the
 * link: posts there take no links, and given one it may share the link instead of the picture. Reddit gets the
 * picture alone too: given text with it, its iOS app makes a text post of the file's path and the link and drops
 * the picture. On a computer the picture goes to the clipboard and the network opens with the link already in
 * the post. In incognito no network gets the link (it carries the birth data): the picture alone on a phone, and
 * the network's empty post page on a computer.
 */
export function planShare(
	target: ShareTarget,
	format: Format,
	mode: ShareMode,
	url: string,
	incognito = false
): ShareAction {
	const picture: Format = target === 'instagram' ? 'instagram' : format;
	const pictureOnly = incognito || target === 'instagram' || target === 'reddit';
	if (mode === 'sheet' || target === 'other') return { kind: 'sheet', picture, link: pictureOnly ? null : url };
	if (target === 'instagram') return { kind: 'download', picture, open: DESKTOP_PAGES.instagram };
	return { kind: 'paste', picture, open: incognito ? DESKTOP_PAGES[target] : postPage(target, url) };
}

/**
 * Where a computer goes after copying the picture: the network's post page with the link in it. Facebook's link
 * page shares the link instead of a picture, and Reddit's image post has only a title, so both open plain.
 */
function postPage(target: NetworkId, url: string): string {
	if (target === 'facebook' || target === 'reddit') return DESKTOP_PAGES[target];
	return networkUrl(target, url);
}

/** Browser only; safe to import during prerender, returns "no" answers there. */
export function shareEnv(): ShareEnv {
	if (typeof navigator === 'undefined' || typeof window === 'undefined') return { fileSheet: false, touch: false };
	let fileSheet: boolean;
	try {
		fileSheet = navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] }) === true;
	} catch {
		fileSheet = false;
	}
	const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
	return { fileSheet, touch };
}

/**
 * Telegram and WhatsApp shrink a shared photo to about 1280 px on its long side, which leaves a tall picture too
 * narrow to read; given several pictures they send an album. They get the tall picture as its pages where the
 * pictures have pages (the pair's); everything else, and the single chart, gets the one picture.
 */
export function pagesFor(target: ShareTarget, picture: Format): boolean {
	return picture === 'tall' && (target === 'telegram' || target === 'whatsapp');
}
