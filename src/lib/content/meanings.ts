import { ROW_ORDER, type AspectType, type BodyId } from '$lib/astro/types';
import type { Locale } from '$lib/i18n/locales';

/**
 * Short texts about a body in a house and about the aspects between two bodies, one file per language in
 * ./meanings. Kept apart from the sign texts and loaded only when a chart table is shown, so pages that never
 * show one don't download them.
 */
export interface MeaningTexts {
	/** Index 0 is the 1st house. */
	houses: Partial<Record<BodyId, string[]>>;
	/** What each kind of aspect does, for any two points. */
	aspectTypes: Record<AspectType, string>;
	/** `<a>-<b>` in ROW_ORDER: [conjunction, sextile or trine, square or opposition]. */
	pairs: Record<string, [string, string, string]>;
}

/** Bodies with a text for each house. Fortune and Vertex have none; the angles are houses themselves. */
export const HOUSE_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'node', 'lilith', 'chiron'];
/** Bodies with a text for each pair: the ten planets and the two angles. */
export const PAIR_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'asc', 'mc'];

/** Every pair key, in ROW_ORDER (66 of them). */
export const PAIR_KEYS: string[] = PAIR_BODIES.flatMap((a, i) => PAIR_BODIES.slice(i + 1).map((b) => `${a}-${b}`));

const files = import.meta.glob<{ default: MeaningTexts }>('./meanings/*.json');

/** Meaning texts for a language; English when that language has no file yet. */
export async function loadMeanings(locale: Locale): Promise<MeaningTexts> {
	const load = files[`./meanings/${locale}.json`] ?? files['./meanings/en.json'];
	return (await load()).default;
}

/** One or two sentences about a body in a house (1–12); null where we have no text. */
export function houseText(texts: MeaningTexts, id: BodyId, house: number | null): string | null {
	if (house === null) return null;
	return texts.houses[id]?.[house - 1] ?? null;
}

/** 0 blends, 1 flows, 2 pulls against. */
export const toneOf = (type: AspectType): 0 | 1 | 2 => (type === 'conjunction' ? 0 : type === 'sextile' || type === 'trine' ? 1 : 2);

/** The pair's text for this kind of aspect (null for pairs we don't cover), and the text about the aspect itself. */
export function aspectText(texts: MeaningTexts, a: BodyId, b: BodyId, type: AspectType): { pair: string | null; type: string } {
	const [x, y] = ROW_ORDER.indexOf(a) <= ROW_ORDER.indexOf(b) ? [a, b] : [b, a];
	return { pair: texts.pairs[`${x}-${y}`]?.[toneOf(type)] ?? null, type: texts.aspectTypes[type] };
}
