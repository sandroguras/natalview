import type { BodyId } from '$lib/astro/types';
import { houseText, type MeaningTexts } from '$lib/content/meanings';
import { placementText, type PlacementTexts } from '$lib/content/placements';
import type { PointId, VedicPoint } from './types';

/**
 * Which of the site's placement texts speaks for a Vedic point: the lagna has the rising sign's, Rahu the North
 * Node's, the seven planets their own. Ketu has none (the site has no South Node texts).
 */
export const TEXT_BODY: Record<PointId, BodyId | null> = {
	lagna: 'asc', sun: 'sun', moon: 'moon', mars: 'mars', mercury: 'mercury', jupiter: 'jupiter',
	venus: 'venus', saturn: 'saturn', rahu: 'node', ketu: null
};

/**
 * The texts for a point's tooltip, as the home table's: its sign (sidereal) and its house (counted as the chart
 * counts them). A point that may be in either of two signs that day gets no sign text rather than a guess, as the
 * panel's summary. Null when there is nothing to say.
 */
export function vedicTipTexts(texts: PlacementTexts, meanings: MeaningTexts | null, p: VedicPoint): { sign: string | null; house: string | null } | null {
	const body = TEXT_BODY[p.id];
	if (!body) return null;
	const sign = p.signs.length === 1 ? placementText(texts, body, p.signs[0]) : null;
	const house = meanings ? houseText(meanings, body, p.house) : null;
	return sign || house ? { sign, house } : null;
}
