import type { BodyId, Chart } from '$lib/astro/types';
import texts from './texts.json';

const SIGNS = texts.signs as Partial<Record<BodyId, string[]>>;

/** One or two sentences about a body in a sign; null where we have no text (Fortune, Vertex, MC). */
export function placementText(id: BodyId, sign: number): string | null {
	return SIGNS[id]?.[sign] ?? null;
}

const firstSentence = (t: string) => t.split(/(?<=[.!?])\s/)[0];

/** First sentences of the Sun, Moon and Rising texts (Rising only when the birth time is known). */
export function chartSummary(chart: Chart): string {
	const ids: BodyId[] = chart.input.timeKnown ? ['sun', 'moon', 'asc'] : ['sun', 'moon'];
	return ids
		.map((id) => {
			const p = chart.points.find((x) => x.id === id);
			const t = p ? placementText(id, p.sign) : null;
			return t ? firstSentence(t) : null;
		})
		.filter((s): s is string => s !== null)
		.join(' ');
}
