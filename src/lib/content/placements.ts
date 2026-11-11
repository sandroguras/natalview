import type { BodyId, Chart } from '$lib/astro/types';
import type { Locale } from '$lib/i18n/locales';

/** Short texts about a body in a sign, one file per language in ./texts. */
export interface PlacementTexts {
	signs: Partial<Record<BodyId, string[]>>;
}

const files = import.meta.glob<{ default: PlacementTexts }>('./texts/*.json');

/** Placement texts for a language; English when that language has no file yet. */
export async function loadTexts(locale: Locale): Promise<PlacementTexts> {
	const load = files[`./texts/${locale}.json`] ?? files['./texts/en.json'];
	return (await load()).default;
}

/** One or two sentences about a body in a sign; null where we have no text (Fortune, Vertex, MC). */
export function placementText(texts: PlacementTexts, id: BodyId, sign: number): string | null {
	return texts.signs[id]?.[sign] ?? null;
}

/** First sentence: up to the first full stop, question or exclamation mark, including Chinese and Japanese ones. */
export const firstSentence = (t: string) => t.split(/(?<=[.!?])\s|(?<=[。！？])/)[0];

/** First sentences of the Sun, Moon and Rising texts (Rising only when the birth time is known). */
export function chartSummary(texts: PlacementTexts, chart: Chart): string {
	const ids: BodyId[] = chart.input.timeKnown ? ['sun', 'moon', 'asc'] : ['sun', 'moon'];
	return ids
		.map((id) => {
			const p = chart.points.find((x) => x.id === id);
			const t = p ? placementText(texts, id, p.sign) : null;
			return t ? firstSentence(t) : null;
		})
		.filter((s): s is string => s !== null)
		.join(' ');
}
