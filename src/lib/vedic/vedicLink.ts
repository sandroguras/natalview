import { isTabHash } from '$lib/form/homeTabs';
import type { ShareState } from '$lib/share/link';
import { encodeShort, LINK_BASE, parseShort, SHARE_TAG, shareLink, type ShortLink } from '$lib/share/short';

/**
 * The Vedic chart's "#…": the home page's short form, with zodiac and houses left at the link base. The page
 * always uses sidereal and whole-sign itself, so only the node and a hand-set offset need to travel.
 */
export function vedicFragment(share: ShareState): string {
	return encodeShort({ ...shareLink(share), settings: { ...LINK_BASE, node: share.settings.node } });
}

/** The full link to a Vedic chart. Always the English address: the redirect script sends each visitor to their language. */
export const vedicUrl = (origin: string, fragment: string) => `${origin}/vedic/${SHARE_TAG}#${fragment}`;

/**
 * The chart in a Vedic page's address, or null. Pair links, old long links and the Compatibility tab's hash are
 * not Vedic charts: the page opens its empty form for them. The link's zodiac and houses are ignored by the page.
 */
export function readVedicHash(hash: string): ShortLink | null {
	if (!hash.replace(/^#/, '') || isTabHash(hash)) return null;
	return parseShort(hash);
}
