import { describe, expect, it } from 'vitest';
import { axisLabels, axisNameTurn, degreeArc, polar, spreadLabels } from './geometry';

const gap = (a: number, b: number) => (((b - a) % 360) + 360) % 360;

describe('polar', () => {
	it('puts the ASC on the left', () => {
		const [x, y] = polar(123, 100, 123);
		expect(x).toBeCloseTo(400, 9);
		expect(y).toBeCloseTo(500, 9);
	});
	it('puts ASC + 90° below the centre (longitude runs counter-clockwise)', () => {
		const [x, y] = polar(213, 100, 123);
		expect(x).toBeCloseTo(500, 9);
		expect(y).toBeCloseTo(600, 9);
	});
});

describe('spreadLabels', () => {
	it('pushes a tight cluster apart to the minimum gap, keeping its centre', () => {
		const out = spreadLabels([100, 102, 104]);
		expect(gap(out[0], out[1])).toBeGreaterThanOrEqual(12.49);
		expect(gap(out[1], out[2])).toBeGreaterThanOrEqual(12.49);
		expect((out[0] + out[1] + out[2]) / 3).toBeCloseTo(102, 6);
	});
	it('keeps order across 0° Aries', () => {
		const [a, b] = spreadLabels([359, 1]);
		expect(gap(a, b)).toBeGreaterThanOrEqual(12.49);
		expect(gap(a, b)).toBeLessThan(180);
	});
	it('leaves well-separated labels alone', () => expect(spreadLabels([0, 90, 200])).toEqual([0, 90, 200]));
	it('returns labels in input order', () => {
		const out = spreadLabels([200, 10, 11]);
		expect(out[0]).toBe(200);
		expect(gap(out[1], out[2])).toBeGreaterThanOrEqual(12.49);
	});
});

describe('axisLabels', () => {
	const gapOf = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

	it('names each axis beside its line, inside the house ring', () => {
		const out = axisLabels(274.0, 235.95);
		expect(out.map((a) => a.name)).toEqual(['ASC', 'DSC', 'MC', 'IC']);
		const axis = [274.0, 94.0, 235.95, 55.95];
		out.forEach((a, k) => expect(gapOf(a.nameAt, axis[k])).toBeCloseTo(4.2, 6));
	});
	it('gives degree and minute within the sign, the same at both ends of an axis', () => {
		const out = axisLabels(296.17, 217.6);
		expect(out.map((a) => [a.deg, a.min])).toEqual([["26°", "10'"], ["26°", "10'"], ["7°", "36'"], ["7°", "36'"]]);
	});
});

describe('degreeArc', () => {
	const ends = (d: string) => {
		const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
		return { start: [n[0], n[1]], end: [n[n.length - 2], n[n.length - 1]] };
	};
	const angleOf = (p: number[]) => Math.atan2(p[1] - 500, p[0] - 500);

	it.each([[100, 190], [100, 10], [37.3, 301.9], [37.3, 121.9]])(
		'centres on the axis point outside the wheel (axis %s°, ASC %s°) and reads left to right',
		(lon, asc) => {
			const arc = degreeArc(lon, asc, 505, 12);
			const { start, end } = ends(arc.d);
			expect(start[0]).toBeLessThan(end[0]);
			const axis = polar(lon, 505, asc);
			const mid = (angleOf(start) + angleOf(end)) / 2;
			// The arc's middle points at the axis (allowing for wrap-around at ±180°).
			const diff = Math.abs(((mid - angleOf(axis) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
			expect(Math.min(diff, Math.abs(diff - Math.PI))).toBeLessThan(1e-4);
			for (const p of [start, end]) expect(Math.hypot(p[0] - 500, p[1] - 500)).toBeCloseTo(arc.r, 1);
		}
	);
	it('on the upper half the text grows outward from the arc; on the lower half it hangs from a wider arc', () => {
		const up = degreeArc(280, 10, 505, 12); // 90° before the ASC: straight up
		const down = degreeArc(100, 10, 505, 12); // 90° after the ASC: straight down
		expect(up.top).toBe(true);
		expect(down.top).toBe(false);
		expect(down.r).toBeGreaterThan(up.r);
	});
});

describe('axisNameTurn', () => {
	// The name sits on its axis and runs across it, along the circle; never upside down.
	const asc = 123;
	it('turns the ASC (on the left) to read from bottom to top', () => expect(axisNameTurn(asc, asc)).toBeCloseTo(-90, 6));
	it('turns the DSC (on the right) to read from top to bottom', () => expect(axisNameTurn(asc + 180, asc)).toBeCloseTo(90, 6));
	it('leaves an MC straight above the centre level', () => expect(Math.abs(axisNameTurn(asc - 90, asc))).toBeCloseTo(0, 6));
	it('leaves an IC straight below the centre level, not upside down', () => expect(Math.abs(axisNameTurn(asc + 90, asc))).toBeCloseTo(0, 6));
	it('keeps a tilted MC readable: the turn stays within a quarter circle', () => {
		for (const lon of [asc - 60, asc - 120, asc + 60, asc + 120]) expect(Math.abs(axisNameTurn(lon, asc))).toBeLessThanOrEqual(90);
	});
});
