/** Pure maths for the background: a slow flight through a star field and occasional planet fly-bys. */

export type Rand = () => number;

/** Small seeded PRNG so the sky looks the same on every visit and in tests. */
export function mulberry32(seed: number): Rand {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** x and y in [-1, 1] across the view; z in (0.05, 1], where 1 is far away. tw is a twinkle phase. */
export interface Star {
	x: number;
	y: number;
	z: number;
	tw: number;
}

const NEAR = 0.05;
const spawn = (rand: Rand, z: number): Star => ({ x: rand() * 2 - 1, y: rand() * 2 - 1, z, tw: rand() * Math.PI * 2 });

export function createStars(n: number, rand: Rand): Star[] {
	return Array.from({ length: n }, () => spawn(rand, NEAR + 0.001 + rand() * (1 - NEAR - 0.001)));
}

/** Moves every star toward the viewer by `speed` depth units per second; ones that pass us start again far away. */
export function stepStars(stars: Star[], dt: number, speed: number, rand: Rand): void {
	for (let i = 0; i < stars.length; i++) {
		const s = stars[i];
		s.z -= speed * dt;
		if (s.z <= NEAR) stars[i] = spawn(rand, 1);
	}
}

/** Screen position, radius and opacity of a star in a w×h view. */
export function project(s: Star, w: number, h: number): { x: number; y: number; r: number; a: number } {
	const cx = w / 2;
	const cy = h / 2;
	const scale = Math.max(cx, cy);
	const near = 1 - s.z;
	return {
		x: cx + (s.x / s.z) * scale * 0.35,
		y: cy + (s.y / s.z) * scale * 0.35,
		r: 0.35 + near * near * 1.9,
		a: Math.min(1, near * 1.6) * Math.min(1, (1 - s.z) * 12)
	};
}

export type PlanetKind = 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';
export const PLANETS: PlanetKind[] = ['jupiter', 'saturn', 'mars', 'neptune', 'venus', 'uranus', 'mercury'];

/** One planet passing by: it appears small near the centre and slides out past `side` (−1 left, 1 right). */
export interface Flyby {
	planet: PlanetKind;
	start: number;
	duration: number;
	side: 1 | -1;
	/** Vertical lane, −1 (top) … 1 (bottom). */
	lane: number;
}

export function flybyFrame(f: Flyby, t: number, w: number, h: number): { x: number; y: number; r: number; a: number } | null {
	const p = (t - f.start) / f.duration;
	if (p < 0 || p > 1) return null;
	const z = 1 - p * 0.92;
	const scale = Math.min(w, h);
	const spread = 0.08 / z;
	return {
		x: w / 2 + f.side * spread * w * 0.45,
		y: h / 2 + f.lane * spread * h * 0.35,
		r: (scale * 0.012) / z,
		a: Math.min(1, p * 6) * Math.min(1, (1 - p) * 5)
	};
}

/**
 * How far up a star at depth z moves when the page has scrolled `scrollY` px: a fraction of the
 * scroll, so the sky trails the content, and more for near stars than far ones, which gives depth.
 */
export function parallaxShift(scrollY: number, z: number): number {
	return scrollY * (0.04 + 0.14 * (1 - z));
}

/** Wraps a y position into the view (with a small margin) so stars pushed off the top come back at the bottom. */
export function wrapY(y: number, h: number, margin = 4): number {
	const period = h + 2 * margin;
	return ((((y + margin) % period) + period) % period) - margin;
}

/** Moves `current` toward `target` with a soft exponential glide; `rate` is per second. */
export function easeToward(current: number, target: number, dt: number, rate = 7): number {
	return current + (target - current) * (1 - Math.exp(-rate * dt));
}
