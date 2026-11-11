import { describe, expect, it } from 'vitest';
import { GRAHA_ORDER, type GrahaId, type VedicChart, type VedicPoint } from './types';
import {
	CHAR_W, LINE_STROKE, NORTH_AXES, NORTH_FLIP_ORDER, NORTH_HOUSES, NUM_FONT, SOUTH_AXES, SOUTH_CELLS, SOUTH_FLIP_ORDER, blockSize,
	firstSignOf, labelRows, occupants, projectFlip, southCell, type Segment
} from './squareLayout';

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

/** Distance from a point to the infinite line through a segment. */
function distanceToLine([px, py]: [number, number], [[ax, ay], [bx, by]]: Segment) {
	return Math.abs((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / Math.hypot(bx - ax, by - ay);
}

/** A point mirrored across the line through a segment. */
function reflect([px, py]: [number, number], [[ax, ay], [bx, by]]: Segment): [number, number] {
	const len = Math.hypot(bx - ax, by - ay);
	const dx = (bx - ax) / len;
	const dy = (by - ay) / len;
	const along = (px - ax) * dx + (py - ay) * dy;
	const fx = ax + along * dx;
	const fy = ay + along * dy;
	return [2 * fx - px, 2 * fy - py];
}

/** The same points, in any order (within 1e-9). */
function sameSet(a: [number, number][], b: [number, number][]) {
	expect(a).toHaveLength(b.length);
	for (const p of a) expect(b.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9)).toBe(true);
}

function onBoundary(p: [number, number], poly: [number, number][]) {
	return poly.some((a, i) => distanceToSegment(p, a, poly[(i + 1) % poly.length]) < 1e-9);
}

const onFrame = ([x, y]: [number, number]) => x === 0 || x === 300 || y === 0 || y === 300;

/** Every part with its axis: the 12 North houses (house order) and the 12 South cells (sign order). */
const PARTS: { name: string; poly: [number, number][]; axis: Segment }[] = [
	...NORTH_HOUSES.map((h, i) => ({ name: `house ${i + 1}`, poly: h.poly, axis: NORTH_AXES[i] })),
	...SOUTH_CELLS.map((_, sign) => ({ name: `sign ${sign}`, poly: southCell(sign), axis: SOUTH_AXES[sign] }))
];

describe('flip order', () => {
	it('North: the left upper triangle first, then clockwise (houses 3, 2, 1, 12 ... 4)', () => {
		expect(NORTH_FLIP_ORDER).toEqual([3, 2, 1, 12, 11, 10, 9, 8, 7, 6, 5, 4]);
		expect([...NORTH_FLIP_ORDER].sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
	});

	it('South: Pisces in the top left corner first, then clockwise round the grid', () => {
		expect(SOUTH_FLIP_ORDER.slice(0, 2)).toEqual([11, 0]);
		expect([...SOUTH_FLIP_ORDER].sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i));
		// Each cell is next to the one before it, and the first one goes right along the top row.
		for (let i = 1; i < 12; i++) {
			const [c0, r0] = SOUTH_CELLS[SOUTH_FLIP_ORDER[i - 1]];
			const [c1, r1] = SOUTH_CELLS[SOUTH_FLIP_ORDER[i]];
			expect(Math.abs(c1 - c0) + Math.abs(r1 - r0)).toBe(1);
		}
		expect(SOUTH_CELLS[SOUTH_FLIP_ORDER[1]]).toEqual([1, 0]);
	});
});

describe('flip axes', () => {
	it('has an axis for each of the 12 North houses and the 12 South cells', () => {
		expect(NORTH_AXES).toHaveLength(12);
		expect(SOUTH_AXES).toHaveLength(12);
	});

	it('ends every axis on its part\'s outline', () => {
		for (const p of PARTS) {
			for (const end of p.axis) expect(onBoundary(end, p.poly), `${p.name} ${end}`).toBe(true);
		}
	});

	it('mirrors every part onto itself across its axis', () => {
		for (const p of PARTS) sameSet(p.poly.map((v) => reflect(v, p.axis)), p.poly);
	});

	it('North: each triangle about the line from its frame edge\'s middle to its inner vertex', () => {
		for (const [i, h] of NORTH_HOUSES.entries()) {
			if (h.shape === 'diamond') continue;
			const inner = h.poly.find((v) => !onFrame(v))!;
			const edge = h.poly.filter(onFrame);
			const mid: [number, number] = [(edge[0][0] + edge[1][0]) / 2, (edge[0][1] + edge[1][1]) / 2];
			sameSet([...NORTH_AXES[i]], [inner, mid]);
		}
	});

	it('North: the top and bottom diamonds about the vertical centre line, the side ones about the horizontal', () => {
		for (const i of [0, 6]) expect(NORTH_AXES[i].every(([x]) => x === 150)).toBe(true);
		for (const i of [3, 9]) expect(NORTH_AXES[i].every(([, y]) => y === 150)).toBe(true);
	});

	it('South: the corner cells about the diagonal from the chart\'s corner, the others about their centre line', () => {
		for (const [sign, [col, row]] of SOUTH_CELLS.entries()) {
			const [a, b] = SOUTH_AXES[sign];
			const corner = (col === 0 || col === 3) && (row === 0 || row === 3);
			if (corner) {
				expect([0, 300]).toContain(a[0]);
				expect([0, 300]).toContain(a[1]);
				expect(Math.abs(b[0] - a[0])).toBe(75);
				expect(Math.abs(b[1] - a[1])).toBe(75);
			} else if (row === 0 || row === 3) {
				expect(a[0]).toBe(col * 75 + 37.5);
				expect(b[0]).toBe(col * 75 + 37.5);
			} else {
				expect(a[1]).toBe(row * 75 + 37.5);
				expect(b[1]).toBe(row * 75 + 37.5);
			}
		}
	});

	it('gives each South sign its own cell', () => {
		for (const [sign, [col, row]] of SOUTH_CELLS.entries()) {
			sameSet(southCell(sign), [[col * 75, row * 75], [col * 75 + 75, row * 75], [col * 75 + 75, row * 75 + 75], [col * 75, row * 75 + 75]]);
		}
	});
});

describe('projectFlip', () => {
	const DEPTH = 500;
	const DIAMOND = PARTS[0];
	const CORNER = PARTS.find((p) => p.name === 'sign 11')!;

	it('leaves the points where they are at 0', () => {
		for (const p of [DIAMOND, CORNER]) {
			const out = projectFlip(p.poly, p.axis, 0, DEPTH);
			out.forEach((q, i) => {
				expect(q[0]).toBeCloseTo(p.poly[i][0], 9);
				expect(q[1]).toBeCloseTo(p.poly[i][1], 9);
			});
		}
	});

	it('lands every part on its own outline at pi: the mirror image of a symmetric shape', () => {
		for (const p of PARTS) sameSet(projectFlip(p.poly, p.axis, Math.PI, DEPTH), p.poly);
	});

	it('shows a part edge on at pi/2: every point on the axis line', () => {
		for (const p of PARTS) {
			for (const q of projectFlip(p.poly, p.axis, Math.PI / 2, DEPTH)) expect(distanceToLine(q, p.axis)).toBeLessThan(1e-9);
		}
	});

	it('works the same about a diagonal axis', () => {
		const half = projectFlip(CORNER.poly, CORNER.axis, Math.PI / 2, DEPTH);
		for (const q of half) expect(distanceToLine(q, CORNER.axis)).toBeLessThan(1e-9);
		sameSet(projectFlip(CORNER.poly, CORNER.axis, Math.PI, DEPTH), CORNER.poly);
		// Part way, the points on the axis stay put and the others move toward it.
		const mid = projectFlip(CORNER.poly, CORNER.axis, Math.PI / 3, DEPTH);
		CORNER.poly.forEach((v, i) => {
			const d = distanceToLine(v, CORNER.axis);
			if (d < 1e-9) expect(Math.hypot(mid[i][0] - v[0], mid[i][1] - v[1])).toBeLessThan(1e-9);
			else expect(distanceToLine(mid[i], CORNER.axis)).toBeLessThan(d);
		});
	});

	it('draws the side turning away smaller than the side turning toward the viewer (perspective)', () => {
		const out = projectFlip(DIAMOND.poly, DIAMOND.axis, Math.PI / 3, DEPTH);
		const left = out.find((_, i) => DIAMOND.poly[i][0] < 150)!;
		const right = out.find((_, i) => DIAMOND.poly[i][0] > 150)!;
		expect(Math.abs(left[0] - 150)).not.toBeCloseTo(Math.abs(right[0] - 150), 3);
		// With no depth it is a plain squash: both sides the same.
		const flat = projectFlip(DIAMOND.poly, DIAMOND.axis, Math.PI / 3, Infinity);
		const l2 = flat.find((_, i) => DIAMOND.poly[i][0] < 150)!;
		const r2 = flat.find((_, i) => DIAMOND.poly[i][0] > 150)!;
		expect(Math.abs(l2[0] - 150)).toBeCloseTo(Math.abs(r2[0] - 150), 9);
	});
});
