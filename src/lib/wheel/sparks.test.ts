import { describe, expect, it } from 'vitest';
import { mulberry32 } from '$lib/sky/starfield';
import { SPARK_RINGS, envelope, spawnSpark, sparkFrame } from './sparks';

describe('sparks', () => {
	it('spawns on one of the wheel rings with a sane speed and life', () => {
		const rand = mulberry32(5);
		for (let i = 0; i < 200; i++) {
			const s = spawnSpark(rand, 10);
			expect(SPARK_RINGS).toContain(s.r);
			expect(s.born).toBe(10);
			expect(s.life).toBeGreaterThanOrEqual(2.5);
			expect(s.life).toBeLessThanOrEqual(5.5);
			expect(Math.abs(s.speed)).toBeGreaterThan(0);
		}
	});
	it('fades in and out, and is gone outside its life', () => {
		expect(envelope(0)).toBe(0);
		expect(envelope(1)).toBe(0);
		expect(envelope(0.5)).toBeCloseTo(1, 6);
		expect(envelope(-0.1)).toBe(0);
		expect(envelope(1.2)).toBe(0);
	});
	it('travels along its ring at its own speed', () => {
		const s = { r: 480, a0: 1, speed: 0.4, life: 4, born: 2, tail: 0.2 };
		const f = sparkFrame(s, 3)!;
		expect(f.angle).toBeCloseTo(1.4, 9);
		expect(f.alpha).toBeGreaterThan(0);
		expect(sparkFrame(s, 6.5)).toBeNull();
		expect(sparkFrame(s, 1)).toBeNull();
	});
});

describe('wheelTransform', () => {
	it('maps wheel units to canvas pixels for the plain wheel and for the wheel with the sky ring', async () => {
		const { wheelTransform } = await import('./sparks');
		const { PLAIN_VIEW, SKY_VIEW } = await import('./skyRing');
		expect(wheelTransform(1000, PLAIN_VIEW)).toEqual({ k: 1, t: 0 });
		const sky = wheelTransform(1208, SKY_VIEW);
		expect(sky.k).toBeCloseTo(1, 9);
		expect(sky.t).toBeCloseTo(104, 9);
		// The wheel's centre (500, 500) lands in the middle of the canvas either way.
		const c = (x: { k: number; t: number }, px: number) => 500 * x.k + x.t - px / 2;
		expect(c(wheelTransform(600, PLAIN_VIEW), 600)).toBeCloseTo(0, 9);
		expect(c(wheelTransform(600, SKY_VIEW), 600)).toBeCloseTo(0, 9);
	});
});
