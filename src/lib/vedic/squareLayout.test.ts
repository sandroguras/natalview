import { describe, expect, it } from 'vitest';
import { GRAHA_ORDER, type GrahaId, type VedicChart, type VedicPoint } from './types';
import { CHAR_W, LINE_STROKE, NORTH_HOUSES, NUM_FONT, SOUTH_CELLS, blockSize, firstSignOf, labelRows, occupants } from './squareLayout';

function inside([x, y]: [number, number], poly: [number, number][]) {
	let on = false;
	for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
		const [xi, yi] = poly[i];
		const [xj, yj] = poly[j];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) on = !on;
	}
	return on;
}

/** Shortest distance from a point to a line segment. */
function distanceToSegment([px, py]: [number, number], [ax, ay]: [number, number], [bx, by]: [number, number]) {
	const dx = bx - ax;
	const dy = by - ay;
	const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
	return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

const NUM_BOX = { w: 2 * CHAR_W * NUM_FONT, h: 8 }; // a two-digit sign number
const LINE_MARGIN = 6; // units between the number and the edge of any line
/** Units between a block of labels and the sign number. */
const NUMBER_GAP = 1.5;

const point = (id: VedicPoint['id'], signs: number[], navamsa: number | null = null, retrograde = false): VedicPoint => ({
	id, lon: 0, retrograde, signs, nakshatras: [0], pada: 1, house: null, navamsa
});

function chart(over: Partial<VedicChart> = {}, signOf: (id: GrahaId) => number = () => 4): VedicChart {
	return {
		timeKnown: true, node: 'mean',
		lagna: point('lagna', [4], 8),
		grahas: GRAHA_ORDER.map((id) => point(id, [signOf(id)], 2)),
		houseBase: 'lagna', firstSign: 4, navamsaLagna: 8, dasha: null, birthJd: 0, drishti: [],
		...over
	};
}

describe('NORTH_HOUSES', () => {
	it('has 12 houses with centre and number inside their own shape', () => {
		expect(NORTH_HOUSES).toHaveLength(12);
		for (const h of NORTH_HOUSES) {
			expect(inside(h.centre, h.poly)).toBe(true);
			expect(inside(h.number, h.poly)).toBe(true);
		}
	});
	it('has the four diamonds at houses 1, 4, 7, 10 and the narrow side triangles at 3, 5, 9, 11', () => {
		const of = (shape: string) => NORTH_HOUSES.map((h, i) => (h.shape === shape ? i + 1 : -1)).filter((i) => i > 0);
		expect(of('diamond')).toEqual([1, 4, 7, 10]);
		expect(of('side')).toEqual([3, 5, 9, 11]);
		expect(of('corner')).toEqual([2, 6, 8, 12]);
	});
	it('keeps a two-digit sign number inside its house and clear of every line', () => {
		for (const [i, h] of NORTH_HOUSES.entries()) {
			const [x, y] = h.number;
			const box: [number, number][] = [
				[x - NUM_BOX.w / 2, y - NUM_BOX.h / 2], [x + NUM_BOX.w / 2, y - NUM_BOX.h / 2],
				[x + NUM_BOX.w / 2, y + NUM_BOX.h / 2], [x - NUM_BOX.w / 2, y + NUM_BOX.h / 2]
			];
			for (const c of box) {
				expect(inside(c, h.poly), `house ${i + 1}`).toBe(true);
				// The house is convex and its edges are the only lines near it: every corner far enough from every edge
				// means the whole box is.
				for (let k = 0; k < h.poly.length; k++) {
					const d = distanceToSegment(c, h.poly[k], h.poly[(k + 1) % h.poly.length]);
					expect(d - LINE_STROKE / 2, `house ${i + 1}`).toBeGreaterThanOrEqual(LINE_MARGIN);
				}
			}
		}
	});
	it('places the numbers symmetrically: 22 u from the centre in a diamond, 20 u from the inner vertex in a triangle', () => {
		for (const [i, h] of NORTH_HOUSES.entries()) {
			const [x, y] = h.number;
			if (h.shape === 'diamond') {
				expect(Math.hypot(x - 150, y - 150), `house ${i + 1}`).toBeCloseTo(22, 6);
			} else {
				// The one vertex of a triangle that is not on the frame.
				const inner = h.poly.find(([px, py]) => px > 0 && px < 300 && py > 0 && py < 300)!;
				expect(Math.hypot(x - inner[0], y - inner[1]), `house ${i + 1}`).toBeCloseTo(20, 6);
			}
		}
	});
});

describe('SOUTH_CELLS', () => {
	it('has 12 distinct cells, none in the middle', () => {
		expect(SOUTH_CELLS).toHaveLength(12);
		expect(new Set(SOUTH_CELLS.map((c) => c.join(','))).size).toBe(12);
		for (const [c, r] of SOUTH_CELLS) expect(c >= 1 && c <= 2 && r >= 1 && r <= 2).toBe(false);
	});
	it('puts the signs where the tradition does', () => {
		expect(SOUTH_CELLS[11]).toEqual([0, 0]);
		expect(SOUTH_CELLS[0]).toEqual([1, 0]);
		expect(SOUTH_CELLS[3]).toEqual([3, 1]);
		expect(SOUTH_CELLS[6]).toEqual([2, 3]);
	});
});

describe('occupants', () => {
	it('returns 12 entries and keeps five grahas in one sign, lagna first', () => {
		const sign = (id: GrahaId) => (['sun', 'moon', 'mars', 'mercury', 'jupiter'].includes(id) ? 4 : 9);
		const o = occupants(chart({}, sign), 'd1');
		expect(o).toHaveLength(12);
		expect(o.map((e) => e.sign)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
		expect(o[4].labels.map((l) => l.id)).toEqual(['lagna', 'sun', 'moon', 'mars', 'mercury', 'jupiter']);
		expect(o[9].labels.map((l) => l.id)).toEqual(['venus', 'saturn', 'rahu', 'ketu']);
	});
	it('marks uncertain and retrograde points', () => {
		const c = chart();
		c.grahas[1] = { ...point('moon', [4, 5]), retrograde: true };
		const moon = occupants(c, 'd1')[4].labels.find((l) => l.id === 'moon');
		expect(moon).toEqual({ id: 'moon', uncertain: true, retrograde: true });
	});
	it('has no lagna when the time is unknown', () => {
		const o = occupants(chart({ lagna: null, timeKnown: false }), 'd1');
		expect(o.flatMap((e) => e.labels).some((l) => l.id === 'lagna')).toBe(false);
	});
	it('uses navamsa signs for D9, never uncertain', () => {
		const c = chart();
		c.grahas[0] = { ...point('sun', [4, 5], 7) };
		const o = occupants(c, 'd9');
		expect(o[8].labels[0]).toEqual({ id: 'lagna', uncertain: false, retrograde: false });
		expect(o[7].labels).toEqual([{ id: 'sun', uncertain: false, retrograde: false }]);
		expect(o[2].labels.map((l) => l.id)).toEqual(GRAHA_ORDER.slice(1));
	});
	it('gives empty D9 entries without a birth time', () => {
		const o = occupants(chart({ timeKnown: false, lagna: null, navamsaLagna: null }), 'd9');
		expect(o).toHaveLength(12);
		expect(o.every((e) => e.labels.length === 0)).toBe(true);
	});
});

describe('firstSignOf', () => {
	it('reads the right field per division', () => {
		const c = chart({ firstSign: 3, navamsaLagna: 10 });
		expect(firstSignOf(c, 'd1')).toBe(3);
		expect(firstSignOf(c, 'd9')).toBe(10);
		expect(firstSignOf(chart({ firstSign: null, navamsaLagna: null }), 'd1')).toBeNull();
	});
});

describe('labelRows', () => {
	it('follows the steps', () => {
		expect(labelRows(1, 'corner')).toEqual({ perRow: 2, fontSize: 13 });
		expect(labelRows(4, 'corner')).toEqual({ perRow: 2, fontSize: 11 });
		expect(labelRows(6, 'corner')).toEqual({ perRow: 2, fontSize: 10 });
		expect(labelRows(9, 'corner')).toEqual({ perRow: 3, fontSize: 6.5 });
		expect(labelRows(6, 'diamond')).toEqual({ perRow: 3, fontSize: 13 });
		expect(labelRows(7, 'diamond')).toEqual({ perRow: 3, fontSize: 11 });
	});
	it('stacks the side triangles one label per row until they are crowded', () => {
		expect(labelRows(1, 'side')).toEqual({ perRow: 1, fontSize: 13 });
		expect(labelRows(2, 'side')).toEqual({ perRow: 1, fontSize: 11 });
		expect(labelRows(4, 'side')).toEqual({ perRow: 1, fontSize: 11 });
		expect(labelRows(5, 'side')).toEqual({ perRow: 1, fontSize: 8.5 });
		expect(labelRows(6, 'side')).toEqual({ perRow: 1, fontSize: 8.5 });
		expect(labelRows(7, 'side')).toEqual({ perRow: 2, fontSize: 8.5 });
		expect(labelRows(8, 'side')).toEqual({ perRow: 2, fontSize: 8.5 });
		expect(labelRows(9, 'side')).toEqual({ perRow: 2, fontSize: 6.5 });
		expect(labelRows(10, 'side')).toEqual({ perRow: 2, fontSize: 6.5 });
	});
});

const marked = (n: number) => Array.from({ length: n }, () => ({ uncertain: true, retrograde: true }));

/** The labels' rectangle must sit inside the house and stay NUMBER_GAP away from the sign number's box. */
function fits(house: number, count: number) {
	const h = NORTH_HOUSES[house - 1];
	const { width, height } = blockSize(marked(count), h.shape);
	const [cx, cy] = h.centre;
	const corners: [number, number][] = [
		[cx - width / 2, cy - height / 2], [cx + width / 2, cy - height / 2],
		[cx + width / 2, cy + height / 2], [cx - width / 2, cy + height / 2]
	];
	const [nx, ny] = h.number;
	const hitsNumber =
		Math.abs(nx - cx) < width / 2 + NUM_BOX.w / 2 + NUMBER_GAP && Math.abs(ny - cy) < height / 2 + NUM_BOX.h / 2 + NUMBER_GAP;
	return { inside: corners.every((c) => inside(c, h.poly)), hitsNumber };
}

describe('blockSize', () => {
	it('keeps labels with both marks inside every triangle, clear of the sign number', () => {
		for (const house of [2, 3, 5, 6, 8, 9, 11, 12]) {
			for (let n = 1; n <= 10; n++) {
				expect(fits(house, n), `house ${house}, ${n} labels`).toEqual({ inside: true, hitsNumber: false });
			}
		}
	});
	it('keeps labels with both marks inside every diamond, clear of the sign number', () => {
		for (const house of [1, 4, 7, 10]) {
			for (let n = 1; n <= 10; n++) {
				expect(fits(house, n), `house ${house}, ${n} labels`).toEqual({ inside: true, hitsNumber: false });
			}
		}
	});
	it('grows with marks', () => {
		const plain = blockSize([{ uncertain: false, retrograde: false }], 'corner').width;
		expect(blockSize(marked(1), 'corner').width).toBeGreaterThan(plain);
	});
});
