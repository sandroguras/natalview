import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { noonJd } from '$lib/astro/__fixtures__/transitChart';
import { skyAt } from '$lib/astro/transits';
import { RING, ringLayout, skyFrame, PLAIN_VIEW, SKY_VIEW } from './skyRing';

beforeAll(async () => {
	await initEphemeris();
});

const radius = (p: number[]) => Math.hypot(p[0] - 500, p[1] - 500);
const angle = (p: number[]) => (Math.atan2(500 - p[1], p[0] - 500) * 180) / Math.PI;
const gap = (a: number, b: number) => {
	const d = Math.abs(a - b) % 360;
	return d > 180 ? 360 - d : d;
};

describe('ringLayout', () => {
	it('puts every transit glyph on the ring, spread apart, with R only when retrograde', () => {
		const sky = skyAt(noonJd('2026-11-13'), 'tropical');
		const ring = ringLayout(sky, 65.36);
		expect(ring.map((r) => r.id)).toEqual(sky.map((p) => p.id));
		for (const r of ring) expect(radius(r.glyph)).toBeCloseTo(RING.glyph, 6);
		for (let i = 0; i < ring.length; i++)
			for (let j = i + 1; j < ring.length; j++) expect(gap(angle(ring[i].glyph), angle(ring[j].glyph))).toBeGreaterThanOrEqual(RING.gap - 1e-6);
		ring.forEach((r, i) => expect(r.retro === null).toBe(!sky[i].retrograde));
		for (const r of ring) {
			expect(radius(r.tick[0])).toBeCloseTo(RING.tickIn, 6);
			expect(radius(r.tick[1])).toBeCloseTo(RING.tickOut, 6);
		}
	});
});

describe('skyFrame', () => {
	it('opens from the natal rim and ends at the exact transit radii', () => {
		expect(skyFrame(0)).toMatchObject({ view: PLAIN_VIEW, inner: 493, outer: 493 });
		expect(skyFrame(1)).toMatchObject({ view: SKY_VIEW, inner: RING.inner, outer: RING.outer, scale: 1 });
	});

	it('keeps the wheel centered and marks aligned with the band in both directions', () => {
		for (const p of [0, .25, .5, .75, 1, .6, .2, 0]) {
			const { view, inner, outer, scale } = skyFrame(p);
			expect(view.x + view.size / 2).toBeCloseTo(500);
			expect(scale * RING.glyph).toBeCloseTo((inner + outer) / 2);
			expect(outer).toBeLessThan(view.size / 2);
			expect(outer - inner).toBeCloseTo(60 * p);
		}
	});
});
