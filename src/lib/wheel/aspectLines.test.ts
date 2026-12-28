import { describe, expect, it } from 'vitest';
import { WHEEL_ASPECT_BODIES, orbLimit } from '../astro/aspects';
import { pairFixture } from '../astro/__fixtures__/pair';
import { aspectStroke, glyphSpots, wheelLines } from './aspectLines';

describe('aspectStroke', () => {
	it('is thickest for an almost exact aspect and thinner as the orb widens', () => {
		const widths = [0.5, 2, 4, 6].map((orb) => aspectStroke(orb, 8).width);
		expect(widths[0]).toBeGreaterThan(widths[1]);
		expect(widths[1]).toBeGreaterThan(widths[2]);
		expect(widths[2]).toBeGreaterThan(widths[3]);
	});
	it('reads on a phone: even the weakest line is at least 2.5 units of the 1000-unit wheel', () => {
		expect(aspectStroke(7.9, 8).width).toBeGreaterThanOrEqual(2.5);
	});
	it('dots only the weak ones, near the edge of the allowed orb', () => {
		expect(aspectStroke(1, 8).dotted).toBe(false);
		expect(aspectStroke(5, 8).dotted).toBe(false);
		expect(aspectStroke(6, 8).dotted).toBe(true);
	});
	it('judges the orb against that aspect’s own limit (a 2.5° sextile to a point is weak)', () => {
		expect(aspectStroke(2.5, 3).dotted).toBe(true);
		expect(aspectStroke(2.5, 10).dotted).toBe(false);
	});
});

describe('glyphSpots', () => {
	it('puts a glyph in the middle of its line', () => {
		expect(glyphSpots([{ a: [0, 0], b: [100, 0] }])).toEqual([[50, 0]]);
	});
	it('moves a glyph along its line when another one already sits there', () => {
		// Two oppositions crossing at the centre.
		const spots = glyphSpots([
			{ a: [300, 500], b: [700, 500] },
			{ a: [500, 300], b: [500, 700] }
		]);
		expect(spots[0]).toEqual([500, 500]);
		expect(Math.hypot(spots[1][0] - 500, spots[1][1] - 500)).toBeGreaterThanOrEqual(30);
		expect(spots[1][0]).toBe(500);
	});
});

describe('wheelLines', () => {
	it('leaves out conjunctions and points outside the wheel', async () => {
		const { pairA } = await pairFixture();
		const lines = wheelLines(pairA);
		expect(lines.length).toBeGreaterThan(0);
		for (const l of lines) {
			expect(l.type).not.toBe('conjunction');
			for (const id of [l.a, l.b]) expect(['asc', 'mc', 'fortune', 'vertex']).not.toContain(id);
		}
	});
	it('uses the user’s limit for thickness, including exact-only aspects', async () => {
		const { pairA } = await pairFixture();
		const input = {
			...pairA.input,
			settings: {
				...pairA.input.settings,
				advanced: { orbs: { square: 2, trine: 0 }, disabled: [], asteroids: [] }
			}
		};
		const lines = wheelLines({
			...pairA,
			input,
			aspects: [
				{ a: 'sun', b: 'moon', type: 'square', orb: 1.8, applying: true },
				{ a: 'mars', b: 'venus', type: 'trine', orb: 0, applying: false }
			]
		});
		expect(lines[0].dotted).toBe(true);
		expect(lines[1].width).toBe(aspectStroke(0, 7).width);
	});
	it('matches aspectStroke', async () => {
		const { pairA } = await pairFixture();
		for (const l of wheelLines(pairA)) {
			expect({ width: l.width, dotted: l.dotted }).toEqual(aspectStroke(l.orb, orbLimit(l.a, l.b, l.type)));
		}
	});
	it('counts the same as the chart’s aspects the wheel shows', async () => {
		const { pairA } = await pairFixture();
		const expected = pairA.aspects.filter(
			(a) => a.type !== 'conjunction' && WHEEL_ASPECT_BODIES.includes(a.a) && WHEEL_ASPECT_BODIES.includes(a.b)
		).length;
		expect(wheelLines(pairA)).toHaveLength(expected);
	});
});
