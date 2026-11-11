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
	/** The four diamonds, the four triangles on the top and bottom edges, the four narrow ones on the sides. */
	shape: HouseShape;
}

/** How a house is shaped, which decides how its labels are stacked. South Indian cells use 'corner'. */
export type HouseShape = 'diamond' | 'corner' | 'side';

/**
 * House 1 is the top diamond, the rest follow anticlockwise. The houses never move, the signs do.
 * Each sign number sits on its house's axis of symmetry: 22 u from the centre in a diamond (the crossing of four
 * lines needs the most air), 20 u from the inner vertex in a triangle.
 */
export const NORTH_HOUSES: NorthHouse[] = [
	{ poly: [[150, 0], [75, 75], [150, 150], [225, 75]], centre: [150, 70], number: [150, 128], shape: 'diamond' },
	{ poly: [[0, 0], [150, 0], [75, 75]], centre: [75, 27], number: [75, 55], shape: 'corner' },
	{ poly: [[0, 0], [75, 75], [0, 150]], centre: [26, 75], number: [55, 75], shape: 'side' },
	{ poly: [[0, 150], [75, 75], [150, 150], [75, 225]], centre: [69, 150], number: [128, 150], shape: 'diamond' },
	{ poly: [[0, 150], [75, 225], [0, 300]], centre: [26, 225], number: [55, 225], shape: 'side' },
	{ poly: [[0, 300], [75, 225], [150, 300]], centre: [75, 273], number: [75, 245], shape: 'corner' },
	{ poly: [[150, 150], [75, 225], [150, 300], [225, 225]], centre: [150, 230], number: [150, 172], shape: 'diamond' },
	{ poly: [[150, 300], [225, 225], [300, 300]], centre: [225, 273], number: [225, 245], shape: 'corner' },
	{ poly: [[300, 300], [225, 225], [300, 150]], centre: [274, 225], number: [245, 225], shape: 'side' },
	{ poly: [[300, 150], [225, 225], [150, 150], [225, 75]], centre: [231, 150], number: [172, 150], shape: 'diamond' },
	{ poly: [[300, 150], [225, 75], [300, 0]], centre: [274, 75], number: [245, 75], shape: 'side' },
	{ poly: [[300, 0], [225, 75], [150, 0]], centre: [225, 27], number: [225, 55], shape: 'corner' }
];

/** The South Indian grid: the signs never move. [column, row] of each sign on a 4 by 4 grid, Aries second on the top row, clockwise. */
export const SOUTH_CELLS: [number, number][] = [
	[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]
];

/** The sign numbers' font size, in units of the square. */
export const NUM_FONT = 10.5;
/** The house lines' stroke width, in units of the square. */
export const LINE_STROKE = 0.7;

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
 * Triangles are narrow, so they shrink sooner than diamonds. The side ones are tall at the frame but narrow where
 * the number sits, so they stack one label per row until that gets too tall.
 */
export function labelRows(count: number, shape: HouseShape): { perRow: number; fontSize: number } {
	if (shape === 'side') {
		if (count <= 1) return { perRow: 1, fontSize: 13 };
		if (count <= 4) return { perRow: 1, fontSize: 11 };
		if (count <= 6) return { perRow: 1, fontSize: 8.5 };
		if (count <= 8) return { perRow: 2, fontSize: 8.5 };
		return { perRow: 2, fontSize: 6.5 };
	}
	if (shape === 'corner') {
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
export function blockSize(labels: { uncertain: boolean; retrograde: boolean }[], shape: HouseShape): { width: number; height: number } {
	const { perRow, fontSize } = labelRows(labels.length, shape);
	let widest = 0;
	for (let i = 0; i < labels.length; i += perRow) {
		const row = labels.slice(i, i + perRow);
		widest = Math.max(widest, row.reduce((sum, l) => sum + labelWidth(l), 0) + (row.length - 1) * LABEL_GAP);
	}
	return { width: widest * fontSize, height: Math.ceil(labels.length / perRow) * fontSize * LINE_STEP };
}

/** Which window of the build inks a line: the long lines first, the diamond (North) or the short lines (South) after. */
export type TracePhase = 'lines' | 'ink' | 'short';

/**
 * One line of a chart as the laser draws it: a polyline from where the tip starts to where it stops. The resting
 * drawing is built from the same data (`pathOf`), so drawing and animation cannot drift apart.
 */
export interface Trace {
	points: [number, number][];
	phase: TracePhase;
	/** Part of the inner diamond, which turns into place while it is inked. */
	turns: boolean;
}

/**
 * North: the four half-diagonals from the corners to the centre, then the diamond, inked by two tips from its top
 * vertex, one each way round, meeting at the bottom one.
 */
export const NORTH_TRACES: Trace[] = [
	{ points: [[0, 0], [150, 150]], phase: 'lines', turns: false },
	{ points: [[300, 0], [150, 150]], phase: 'lines', turns: false },
	{ points: [[300, 300], [150, 150]], phase: 'lines', turns: false },
	{ points: [[0, 300], [150, 150]], phase: 'lines', turns: false },
	{ points: [[150, 0], [0, 150], [150, 300]], phase: 'ink', turns: true },
	{ points: [[150, 0], [300, 150], [150, 300]], phase: 'ink', turns: true }
];

/** South: the two long lines each way across the grid, then the four short ones from the frame inward. */
export const SOUTH_TRACES: Trace[] = [
	{ points: [[75, 0], [75, 300]], phase: 'lines', turns: false },
	{ points: [[225, 0], [225, 300]], phase: 'lines', turns: false },
	{ points: [[0, 75], [300, 75]], phase: 'lines', turns: false },
	{ points: [[0, 225], [300, 225]], phase: 'lines', turns: false },
	{ points: [[150, 0], [150, 75]], phase: 'short', turns: false },
	{ points: [[150, 300], [150, 225]], phase: 'short', turns: false },
	{ points: [[0, 150], [75, 150]], phase: 'short', turns: false },
	{ points: [[300, 150], [225, 150]], phase: 'short', turns: false }
];

/**
 * The outer frame: 3.5 u outside the square, so every house line ends on the inner frame (the square's own edge)
 * and none runs through it.
 */
export const FRAME_OUT = 3.5;

/** The laser's sweep along the outer frame (nothing is redrawn, only a glow left behind): both ways from the top middle to the bottom middle. */
export const FRAME_SWEEP: [number, number][][] = [
	[[150, -FRAME_OUT], [-FRAME_OUT, -FRAME_OUT], [-FRAME_OUT, 300 + FRAME_OUT], [150, 300 + FRAME_OUT]],
	[[150, -FRAME_OUT], [300 + FRAME_OUT, -FRAME_OUT], [300 + FRAME_OUT, 300 + FRAME_OUT], [150, 300 + FRAME_OUT]]
];

const sameXY = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1];

/** One polyline as SVG path data. */
export const polylinePath = (points: [number, number][]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');

/**
 * The resting drawing of a set of traces as one path. Two traces in a row that leave the same point and meet at the
 * same point (the diamond's two halves) become one closed shape, so its corners join as they always did.
 */
export function pathOf(traces: Trace[]): string {
	let d = '';
	for (let i = 0; i < traces.length; i++) {
		const a = traces[i].points;
		const b = traces[i + 1]?.points;
		if (b && sameXY(a[0], b[0]) && sameXY(a[a.length - 1], b[b.length - 1])) {
			d += polylinePath([...a, ...b.slice(1, -1).reverse()]) + 'Z';
			i++;
		} else d += polylinePath(a);
	}
	return d;
}
