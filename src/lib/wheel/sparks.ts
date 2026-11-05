/**
 * Pure maths for the "living" wheel: sparks that run along the rings, and the gentle tilt that follows
 * the pointer. Everything here is in the wheel's own 1000×1000 units (centre 500, 500) and seconds.
 */
import type { Rand } from '$lib/sky/starfield';

/** Ring radii a spark can run along: outer rim, zodiac band edges, inner house rings. */
export const SPARK_RINGS = [493, 480, 418, 246, 206] as const;

export interface Spark {
	r: number;
	/** Start angle, radians. */
	a0: number;
	/** Angular speed, radians per second; the sign is the direction. */
	speed: number;
	life: number;
	born: number;
	/** Tail length, radians. */
	tail: number;
}

export function spawnSpark(rand: Rand, now: number): Spark {
	const r = SPARK_RINGS[Math.floor(rand() * SPARK_RINGS.length)];
	const linear = 110 + rand() * 90; // units per second along the ring
	const speed = (linear / r) * (rand() < 0.5 ? -1 : 1);
	return { r, a0: rand() * Math.PI * 2, speed, life: 2.5 + rand() * 3, born: now, tail: (linear * 0.75) / r };
}

/** 0 → 1 → 0 over a life (p from 0 to 1): a soft rise and fall, nothing outside. */
export function envelope(p: number): number {
	if (p <= 0 || p >= 1) return 0;
	return Math.sin(Math.PI * p) ** 1.5;
}

/** Where a spark's head is now and how bright it is; null before it is born or after it has faded. */
export function sparkFrame(s: Spark, now: number): { angle: number; alpha: number } | null {
	const p = (now - s.born) / s.life;
	if (p < 0 || p > 1) return null;
	return { angle: s.a0 + s.speed * (now - s.born), alpha: envelope(p) };
}

export const MAX_TILT = 3; // degrees

/** Tilt (degrees around x and y) that leans the wheel toward a pointer at (px, py). */
export function tiltFor(px: number, py: number, box: { left: number; top: number; width: number; height: number }): { x: number; y: number } {
	const clamp = (v: number) => Math.max(-1, Math.min(1, v));
	const dx = clamp((px - (box.left + box.width / 2)) / (box.width / 2));
	const dy = clamp((py - (box.top + box.height / 2)) / (box.height / 2));
	return { x: -dy * MAX_TILT + 0, y: dx * MAX_TILT + 0 }; // + 0 turns -0 into 0
}
