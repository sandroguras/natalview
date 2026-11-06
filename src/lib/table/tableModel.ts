import { formatDegMin } from '$lib/astro/format';
import type { AspectType, BodyId, Chart } from '$lib/astro/types';
import { pointWindow } from '$lib/wheel/timeline';

export type AspectCell =
	| { kind: 'empty' }
	| { kind: 'aspect'; type: AspectType; orb: number; applying: boolean; tight: boolean; wide: boolean }
	| { kind: 'diagonal' };

export interface TableRow {
	id: BodyId;
	name: string;
	retrograde: boolean;
	sign: number;
	degMin: string;
	house: number | null;
	/** `cells.length === rowIndex + 1`; the last cell is the diagonal. */
	cells: AspectCell[];
}

/** `names`: body names in the visitor's language (messages.bodies). */
export function buildTableModel(chart: Chart, names: Record<BodyId, string>): TableRow[] {
	const key = (a: BodyId, b: BodyId) => `${a}|${b}`;
	const aspects = new Map(chart.aspects.flatMap((a) => [[key(a.a, a.b), a], [key(a.b, a.a), a]] as const));
	return chart.points.map((p, i) => ({
		id: p.id,
		name: names[p.id],
		retrograde: p.retrograde,
		sign: p.sign,
		degMin: formatDegMin(p.lon),
		house: p.house,
		cells: [
			...chart.points.slice(0, i).map((q): AspectCell => {
				const a = aspects.get(key(p.id, q.id));
				return a
					? { kind: 'aspect', type: a.type, orb: a.orb, applying: a.applying, tight: a.orb < 1, wide: a.orb > 6 }
					: { kind: 'empty' };
			}),
			{ kind: 'diagonal' }
		]
	}));
}

export function rowPhase(index: number, isAngle: boolean, t: number): 'waiting' | 'live' | 'done' {
	if (t === Infinity) return 'done';
	const w = pointWindow(index, isAngle);
	return t < w.start ? 'waiting' : t < w.start + w.dur ? 'live' : 'done';
}
