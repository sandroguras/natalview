import { describe, expect, it } from 'vitest';
import { axisLabels, polar, spreadLabels } from './geometry';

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
	it('names each axis beside its line and puts its degree on the line itself (drawn where the line ends)', () => {
		const out = axisLabels(274.0, 235.95);
		expect(out.map((a) => a.name)).toEqual(['ASC', 'DSC', 'MC', 'IC']);
		const axis = [274.0, 94.0, 235.95, 55.95];
		out.forEach((a, k) => {
			expect(gapOf(a.nameAt, axis[k])).toBeCloseTo(4.2, 6);
			expect(gapOf(a.degreeAt, axis[k])).toBeCloseTo(0, 6);
		});
	});
	it('reads the degree and minute within the sign, the same for both ends of an axis', () => {
		const out = axisLabels(274.0, 235.95);
		expect(out.map((a) => a.degree)).toEqual(["4°00'", "4°00'", "25°57'", "25°57'"]);
	});
});
