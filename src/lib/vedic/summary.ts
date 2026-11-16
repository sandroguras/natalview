import { firstSentence } from '$lib/content/placements';
import type { VedicTexts } from './tips';
import type { PointId, VedicChart } from './types';

/**
 * The panel's short paragraph under the big three: the first sentence of the Vedic texts for the lagna, the Moon and
 * the Sun, each in its sidereal sign (the table's tooltips open with the same sentences). A point that may be in
 * either of two signs that day says nothing rather than guess, and without a birth time there is no lagna to describe.
 */
export function vedicSummary(texts: VedicTexts, chart: VedicChart): string {
	const moon = chart.grahas.find((g) => g.id === 'moon');
	const sun = chart.grahas.find((g) => g.id === 'sun');
	const parts: [PointId, number[] | undefined][] = [
		['lagna', chart.timeKnown ? chart.lagna?.signs : undefined],
		['moon', moon?.signs],
		['sun', sun?.signs]
	];
	return parts
		.map(([id, signs]) => {
			if (!signs || signs.length !== 1) return null;
			const t = texts.signs[id]?.[signs[0]];
			return t ? firstSentence(t) : null;
		})
		.filter((s): s is string => s !== null)
		// Chinese and Japanese put no space after a full stop.
		.reduce((all, s) => (all ? all + (/[。！？]$/.test(all) ? '' : ' ') + s : s), '');
}
