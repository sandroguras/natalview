import { isTabHash } from '$lib/form/homeTabs';
import type { ShareState } from '$lib/share/link';
import { encodeShort, LINK_BASE, parseShort, shareLink, type ShortLink } from '$lib/share/short';

/**
 * The map's "#…": the home page's short form with the settings left at the link base. The lines don't depend on
 * the zodiac, the houses or the node, so only the birth and a hand-set offset travel.
 */
export function mapFragment(share: ShareState): string {
	return encodeShort({ ...shareLink(share), settings: { ...LINK_BASE } });
}

/** The full link to a map. Always the English address: the redirect script sends each visitor to their language. */
export const mapUrl = (origin: string, fragment: string) => `${origin}/astrocartography/#${fragment}`;

/** The birth in the map page's address, or null: pair links and the Compatibility tab's hash open the empty form. */
export function readMapHash(hash: string): ShortLink | null {
	if (!hash.replace(/^#/, '') || isTabHash(hash)) return null;
	return parseShort(hash);
}
