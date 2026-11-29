import { isTabHash } from '$lib/form/homeTabs';
import type { ShareState } from '$lib/share/link';
import { encodePair, encodeShort, LINK_BASE, parsePair, parseShort, SHARE_TAG, shareLink, type PairLink, type ShortLink } from '$lib/share/short';

/**
 * The map's "#…": the home page's short form with the settings left at the link base. The lines don't depend on
 * the zodiac, the houses or the node, so only the birth and a hand-set offset travel.
 */
export function mapFragment(share: ShareState): string {
	return encodeShort({ ...shareLink(share), settings: { ...LINK_BASE } });
}

/** The full link to a map. Always the English address: the redirect script sends each visitor to their language. */
export const mapUrl = (origin: string, fragment: string) => `${origin}/astrocartography/${SHARE_TAG}#${fragment}`;

/** A map for two: both births, as the home page's pair links carry them (the settings left at the link base). */
export function mapPairFragment(a: ShareState, b: ShareState): string {
	return encodePair({ a: { ...shareLink(a), settings: { ...LINK_BASE } }, b: shareLink(b) });
}

/** The birth in the map page's address, or null: the Compatibility tab's hash opens the empty form. */
export function readMapHash(hash: string): ShortLink | null {
	if (!hash.replace(/^#/, '') || isTabHash(hash)) return null;
	return parseShort(hash) ?? parsePair(hash)?.a ?? null;
}

/** Both births of a map for two in the address, or null. */
export function readMapPair(hash: string): PairLink | null {
	if (!hash.replace(/^#/, '') || isTabHash(hash)) return null;
	return parsePair(hash);
}
