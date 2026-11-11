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
	{ poly: [[0, 0], [75, 75], [0, 150]], centre: [27, 75], number: [58, 79], corner: true },
	{ poly: [[0, 150], [75, 75], [150, 150], [75, 225]], centre: [75, 150], number: [134, 154], corner: false },
	{ poly: [[0, 150], [75, 225], [0, 300]], centre: [27, 225], number: [58, 229], corner: true },
	{ poly: [[0, 300], [75, 225], [150, 300]], centre: [75, 273], number: [75, 246], corner: true },
	{ poly: [[150, 150], [75, 225], [150, 300], [225, 225]], centre: [150, 230], number: [150, 172], corner: false },
	{ poly: [[150, 300], [225, 225], [300, 300]], centre: [225, 273], number: [225, 246], corner: true },
	{ poly: [[300, 300], [225, 225], [300, 150]], centre: [273, 225], number: [242, 229], corner: true },
	{ poly: [[300, 150], [225, 225], [150, 150], [225, 75]], centre: [225, 150], number: [166, 154], corner: false },
	{ poly: [[300, 150], [225, 75], [300, 0]], centre: [273, 75], number: [242, 79], corner: true },
	{ poly: [[300, 0], [225, 75], [150, 0]], centre: [225, 27], number: [225, 60], corner: true }
];

/** The South Indian grid: the signs never move. [column, row] of each sign on a 4 by 4 grid, Aries second on the top row, clockwise. */
export const SOUTH_CELLS: [number, number][] = [
	[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]
];

/**
 * How many labels go on one row and how big they are, so a crowded house still fits.
 * A corner triangle has about 50 by 44 units of room around its centre, a diamond more.
 */
export function labelRows(count: number, corner: boolean): { perRow: number; fontSize: number } {
	if (corner) {
		if (count <= 4) return { perRow: 2, fontSize: 13 };
		if (count <= 6) return { perRow: 2, fontSize: 11 };
		return { perRow: 3, fontSize: 8 };
	}
	return { perRow: 3, fontSize: count <= 6 ? 13 : 11 };
}
