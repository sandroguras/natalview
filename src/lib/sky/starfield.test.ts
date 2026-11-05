import { describe, expect, it } from 'vitest';
import { createStars, easeToward, flybyFrame, mulberry32, parallaxShift, project, stepStars, wrapY, type Flyby } from './starfield';

describe('mulberry32', () => {
	it('is deterministic for a seed', () => {
		const a = mulberry32(7);
		const b = mulberry32(7);
		expect([a(), a(), a()]).toEqual([b(), b(), b()]);
	});
	it('returns numbers in [0, 1)', () => {
		const r = mulberry32(1);
		for (let i = 0; i < 1000; i++) {
			const v = r();
			expect(v).toBeGreaterThanOrEqual(0);
			expect(v).toBeLessThan(1);
		}
	});
});

describe('stars', () => {
	it('creates stars inside the view volume', () => {
		const stars = createStars(200, mulberry32(3));
		expect(stars).toHaveLength(200);
		for (const s of stars) {
			expect(Math.abs(s.x)).toBeLessThanOrEqual(1);
			expect(Math.abs(s.y)).toBeLessThanOrEqual(1);
			expect(s.z).toBeGreaterThan(0.05);
			expect(s.z).toBeLessThanOrEqual(1);
		}
	});
	it('moves stars toward the viewer and respawns them far away', () => {
		const stars = [{ x: 0.2, y: 0.1, z: 0.06, tw: 0 }];
		stepStars(stars, 1, 0.05, mulberry32(1));
		expect(stars[0].z).toBe(1);
		const near = [{ x: 0.2, y: 0.1, z: 0.5, tw: 0 }];
		stepStars(near, 1, 0.05, mulberry32(1));
		expect(near[0].z).toBeCloseTo(0.45, 9);
	});
	it('projects a centred star to the centre and makes near stars bigger', () => {
		const far = project({ x: 0, y: 0, z: 1, tw: 0 }, 800, 600);
		expect(far.x).toBe(400);
		expect(far.y).toBe(300);
		const near = project({ x: 0, y: 0, z: 0.2, tw: 0 }, 800, 600);
		expect(near.r).toBeGreaterThan(far.r);
	});
	it('spreads a star outward as it approaches', () => {
		const a = project({ x: 0.3, y: 0, z: 0.8, tw: 0 }, 800, 600);
		const b = project({ x: 0.3, y: 0, z: 0.4, tw: 0 }, 800, 600);
		expect(b.x).toBeGreaterThan(a.x);
	});
});

describe('flybyFrame', () => {
	const f: Flyby = { planet: 'saturn', start: 0, duration: 16, side: 1, lane: 0.2 };
	it('is hidden before it starts and after it ends', () => {
		expect(flybyFrame(f, -1, 800, 600)).toBeNull();
		expect(flybyFrame(f, 17, 800, 600)).toBeNull();
	});
	it('grows as the planet comes closer', () => {
		const a = flybyFrame(f, 2, 800, 600)!;
		const b = flybyFrame(f, 12, 800, 600)!;
		expect(b.r).toBeGreaterThan(a.r);
	});
	it('passes on its own side of the screen', () => {
		const late = flybyFrame(f, 14, 800, 600)!;
		expect(late.x).toBeGreaterThan(400);
		const left = flybyFrame({ ...f, side: -1 }, 14, 800, 600)!;
		expect(left.x).toBeLessThan(400);
	});
	it('fades in at the start', () => {
		expect(flybyFrame(f, 0.2, 800, 600)!.a).toBeLessThan(flybyFrame(f, 4, 800, 600)!.a);
	});
});

describe('scroll parallax', () => {
	it('moves the sky slower than the page, and near stars more than far ones', () => {
		const far = parallaxShift(1000, 1);
		const near = parallaxShift(1000, 0.1);
		expect(far).toBeGreaterThan(0);
		expect(near).toBeGreaterThan(far);
		expect(near).toBeLessThan(250); // well under the 1000 px the page moved
		expect(parallaxShift(0, 0.5)).toBe(0);
	});
	it('wraps a shifted star back in from the bottom so the sky never runs out', () => {
		expect(wrapY(-10, 600)).toBeCloseTo(598, 9);
		expect(wrapY(300, 600)).toBe(300);
		expect(wrapY(-610, 600)).toBeCloseTo(-2, 9);
		expect(wrapY(605, 600)).toBe(605 - 608);
	});
	it('glides toward the scroll position instead of jumping', () => {
		const step = easeToward(0, 100, 1 / 60);
		expect(step).toBeGreaterThan(0);
		expect(step).toBeLessThan(100);
		expect(easeToward(0, 100, 5)).toBeCloseTo(100, 3);
		expect(easeToward(40, 40, 1 / 60)).toBe(40);
	});
});
