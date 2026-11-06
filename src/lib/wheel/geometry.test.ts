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
	/** Distance from a longitude to the nearest sign glyph (drawn at 15° of each sign). */
	const toGlyph = (lon: number) => Math.abs((((lon % 30) + 30) % 30) - 15);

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
	it('turns the degree along its axis line, never upside down', () => {
		// ASC on the left, DSC on the right: horizontal; MC and IC near the vertical: turned to follow the line.
		const [ascL, dscL, mcL, icL] = axisLabels(100, 10);
		expect(ascL.rotate).toBeCloseTo(0, 6);
		expect(dscL.rotate).toBeCloseTo(0, 6);
		for (const a of axisLabels(37.3, 301.9)) {
			expect(a.rotate).toBeGreaterThan(-90);
			expect(a.rotate).toBeLessThanOrEqual(90);
		}
		// MC 90° from the ASC is straight up: the line is vertical, so is the text.
		expect(Math.abs(mcL.rotate)).toBeCloseTo(90, 6);
		expect(Math.abs(icL.rotate)).toBeCloseTo(90, 6);
	});
	it.each([4.0, 12.0, 14.9, 15.0, 15.2, 18.0, 26.17, 29.99, 0.0])(
		'puts the degree in the zodiac band hugging the axis (at %s° of a sign), clear of the sign glyph',
		(d) => {
			for (const sign of [0, 3, 9]) {
				const lon = sign * 30 + d;
				for (const a of axisLabels(lon, lon + 90)) {
					const axis = a.name === 'ASC' ? lon : a.name === 'DSC' ? lon + 180 : a.name === 'MC' ? lon + 90 : lon + 270;
					expect(gapOf(a.degreeAt, axis)).toBeGreaterThanOrEqual(2 - 1e-9);
					expect(gapOf(a.degreeAt, axis)).toBeLessThanOrEqual(7);
					expect(toGlyph(a.degreeAt)).toBeGreaterThanOrEqual(4.5 - 1e-9);
				}
			}
		}
	);
});
