import { GRAHA_ORDER, type PointId, type VedicChart } from './types';
import type { Division } from './chartStyle';

/** Everything below is drawn on a 300 by 300 square. */

export interface Occupant {
	id: PointId;
	/** The point may be in the next sign too (birth time unknown). */
	uncertain: boolean;
	retrograde: boolean;
}

/** What sits in each of the 12 signs of one chart, lagna first, then the grahas in table order. */
export function occupants(chart: VedicChart, division: Division): { sign: number; labels: Occupant[] }[] {
	const out = Array.from({ length: 12 }, (_, sign) => ({ sign, labels: [] as Occupant[] }));
	if (division === 'd9') {
		if (!chart.timeKnown || chart.navamsaLagna === null) return out;
		if (chart.lagna) out[chart.navamsaLagna].labels.push({ id: 'lagna', uncertain: false, retrograde: false });
		for (const id of GRAHA_ORDER) {
			const g = chart.grahas.find((p) => p.id === id);
			if (g && g.navamsa !== null) out[g.navamsa].labels.push({ id, uncertain: false, retrograde: g.retrograde });
		}
		return out;
	}
	if (chart.lagna) {
		out[chart.lagna.signs[0]].labels.push({ id: 'lagna', uncertain: chart.lagna.signs.length > 1, retrograde: false });
	}
	for (const id of GRAHA_ORDER) {
		const g = chart.grahas.find((p) => p.id === id);
		if (g) out[g.signs[0]].labels.push({ id, uncertain: g.signs.length > 1, retrograde: g.retrograde });
	}
	return out;
}

/** The sign that gets the tint: house 1 (D1) or the D9 lagna sign; null when the chart has no houses. */
export function firstSignOf(chart: VedicChart, division: Division): number | null {
	return division === 'd1' ? chart.firstSign : chart.navamsaLagna;
}

export interface NorthHouse {
	poly: [number, number][];
	/** Middle of the label block. */
	centre: [number, number];
	/** Where the sign number goes. */
	number: [number, number];
	/** The eight triangles; the four diamonds are false. */
	corner: boolean;
}

/** House 1 is the top diamond, the rest follow anticlockwise. The houses never move, the signs do. */
export const NORTH_HOUSES: NorthHouse[] = [
	{ poly: [[150, 0], [75, 75], [150, 150], [225, 75]], centre: [150, 70], number: [150, 136], corner: false },
	{ poly: [[0, 0], [150, 0], [75, 75]], centre: [75, 27], number: [75, 60], corner: true },
	{ poly: [[0, 0], [75, 75], [0, 150]], centre: [32, 75], number: [68, 75], corner: true },
	{ poly: [[0, 150], [75, 75], [150, 150], [75, 225]], centre: [75, 150], number: [134, 154], corner: false },
	{ poly: [[0, 150], [75, 225], [0, 300]], centre: [32, 225], number: [68, 225], corner: true },
	{ poly: [[0, 300], [75, 225], [150, 300]], centre: [75, 273], number: [75, 246], corner: true },
	{ poly: [[150, 150], [75, 225], [150, 300], [225, 225]], centre: [150, 230], number: [150, 172], corner: false },
	{ poly: [[150, 300], [225, 225], [300, 300]], centre: [225, 273], number: [225, 246], corner: true },
	{ poly: [[300, 300], [225, 225], [300, 150]], centre: [268, 225], number: [232, 225], corner: true },
	{ poly: [[300, 150], [225, 225], [150, 150], [225, 75]], centre: [225, 150], number: [166, 154], corner: false },
	{ poly: [[300, 150], [225, 75], [300, 0]], centre: [268, 75], number: [232, 75], corner: true },
	{ poly: [[300, 0], [225, 75], [150, 0]], centre: [225, 27], number: [225, 60], corner: true }
];

/** The South Indian grid: the signs never move. [column, row] of each sign on a 4 by 4 grid, Aries second on the top row, clockwise. */
export const SOUTH_CELLS: [number, number][] = [
	[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]
];

/** Layout numbers, all as fractions of the label font size; the component draws with these, so blockSize describes what is drawn. */
/** Distance between two text lines. */
export const LINE_STEP = 1.15;
/** Space between two labels in a row. */
export const LABEL_GAP = 0.6;
/** One character of the mono font. */
export const CHAR_W = 0.6;
/** The "?" after an uncertain label. */
export const MARK_Q_W = CHAR_W;
/** The raised R is drawn at this share of the label size. */
export const MARK_R_SCALE = 0.65;
export const MARK_R_W = CHAR_W * MARK_R_SCALE;
/** How far the R sits above the line. */
export const MARK_RAISE = 0.4;

/**
 * How many labels go on one row and how big they are, so a crowded house still fits.
 * Corner triangles are narrow (the side ones have the least room), so they shrink sooner than diamonds.
 */
export function labelRows(count: number, corner: boolean): { perRow: number; fontSize: number } {
	if (corner) {
		if (count <= 1) return { perRow: 2, fontSize: 13 };
		if (count <= 4) return { perRow: 2, fontSize: 11 };
		if (count <= 6) return { perRow: 2, fontSize: 10 };
		if (count <= 8) return { perRow: 2, fontSize: 8.5 };
		return { perRow: 3, fontSize: 6.5 };
	}
	return { perRow: 3, fontSize: count <= 6 ? 13 : 11 };
}

/** Width of one label with its marks, in units of the font size. */
function labelWidth(l: { uncertain: boolean; retrograde: boolean }) {
	return 2 * CHAR_W + (l.uncertain ? MARK_Q_W : 0) + (l.retrograde ? MARK_R_W : 0);
}

/** The room the labels of one house take: the widest row and all rows together. */
export function blockSize(labels: { uncertain: boolean; retrograde: boolean }[], corner: boolean): { width: number; height: number } {
	const { perRow, fontSize } = labelRows(labels.length, corner);
	let widest = 0;
	for (let i = 0; i < labels.length; i += perRow) {
		const row = labels.slice(i, i + perRow);
		widest = Math.max(widest, row.reduce((sum, l) => sum + labelWidth(l), 0) + (row.length - 1) * LABEL_GAP);
	}
	return { width: widest * fontSize, height: Math.ceil(labels.length / perRow) * fontSize * LINE_STEP };
}
