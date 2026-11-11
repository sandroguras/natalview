import { firstSentence, placementText, type PlacementTexts } from '$lib/content/placements';
import type { BodyId } from '$lib/astro/types';
import type { VedicChart } from './types';

/**
 * The panel's short paragraph under the big three: the first sentence of the site's placement texts for the
 * lagna (the rising sign's text), the Moon and the Sun, each in its sidereal sign. A body that may be in either of
 * two signs that day says nothing rather than guess, and without a birth time there is no lagna to describe.
 */
export function vedicSummary(texts: PlacementTexts, chart: VedicChart): string {
	const moon = chart.grahas.find((g) => g.id === 'moon');
	const sun = chart.grahas.find((g) => g.id === 'sun');
	const parts: [BodyId, number[] | undefined][] = [
		['asc', chart.timeKnown ? chart.lagna?.signs : undefined],
		['moon', moon?.signs],
		['sun', sun?.signs]
	];
	return parts
		.map(([id, signs]) => {
			if (!signs || signs.length !== 1) return null;
			const t = placementText(texts, id, signs[0]);
			return t ? firstSentence(t) : null;
		})
		.filter((s): s is string => s !== null)
		.join(' ');
}
