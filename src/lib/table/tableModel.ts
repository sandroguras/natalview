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

/**
 * A quick build of `rows` rows in `ms`, used by the pair's person tables: the rows land top to bottom, each row's
 * aspect cells pop with it and the elements grid fills as they land, so the table moves as one wave instead of
 * rows first, then the elements, then the aspects. Its clock starts at 0 when the table is shown.
 */
export interface QuickPace {
	rows: number;
	ms: number;
}

/** Share of the whole build that one row takes to land (its degree spinning into place). */
const QUICK_ROW_SHARE = 0.35;

export function quickRowWindow(index: number, pace: QuickPace): { start: number; dur: number } {
	const dur = pace.ms * QUICK_ROW_SHARE;
	const gap = pace.rows > 1 ? (pace.ms - dur) / (pace.rows - 1) : 0;
	return { start: index * gap, dur };
}

/** When the aspect cells of row `row` pop under a quick pace: a third of the way into that row's landing. */
export function quickCellAt(row: number, pace: QuickPace): number {
	const w = quickRowWindow(row, pace);
	return w.start + w.dur / 3;
}

/** A row's landing window: the single chart's timeline (in step with the wheel), or the quick pace. */
export function rowWindow(index: number, isAngle: boolean, pace?: QuickPace): { start: number; dur: number } {
	return pace ? quickRowWindow(index, pace) : pointWindow(index, isAngle);
}

export function rowPhase(index: number, isAngle: boolean, t: number, pace?: QuickPace): 'waiting' | 'live' | 'done' {
	if (t === Infinity) return 'done';
	const w = rowWindow(index, isAngle, pace);
	return t < w.start ? 'waiting' : t < w.start + w.dur ? 'live' : 'done';
}

/** How much the table's CSS entrance effects (row flare, cell spark, glyph pop) shorten for a quick build. */
export const quickCssScale = (ms: number) => Math.min(1, ms / 2000);

/** When a quick build is fully at rest: the last row's flare (1.3 s at scale 1) has faded too. */
export const quickSettleMs = (ms: number) => ms + 1300 * quickCssScale(ms);

/** How long a person's table in the pair view takes to build, in ms. */
export const PAIR_TABLE_MS = 1000;

/**
 * The pair tables' build time. For trying speeds on a phone, `?anim=<ms>` in the link overrides it
 * (100 to 10000 ms; anything else is ignored).
 */
export function pairTableMs(search: string = typeof location === 'undefined' ? '' : location.search): number {
	const raw = new URLSearchParams(search).get('anim');
	const ms = raw === null ? NaN : Number(raw);
	return Number.isFinite(ms) && ms >= 100 && ms <= 10000 ? ms : PAIR_TABLE_MS;
}
