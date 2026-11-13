import { describe, expect, it } from 'vitest';
import { SKY_BUILD, skyBuildFrame, skyBuildTotal } from './skyTimeline';

const fr = [0, 0.1, 0.5, 0.99];

describe('skyBuildFrame', () => {
	it('starts with nothing and ends with everything', () => {
		const a = skyBuildFrame(0, fr);
		expect(a.band).toBe(0);
		expect(a.glyphs.every((g) => g === 0)).toBe(true);
		expect(a.laser).toBe(0);
		const z = skyBuildFrame(skyBuildTotal(fr), fr);
		expect(z.band).toBe(1);
		expect(z.glyphs.every((g) => g === 1)).toBe(true);
		expect(z.laser).toBe(1);
		expect(z.halo).toBe(1);
	});

	it('only ever moves forward', () => {
		let prev = skyBuildFrame(0, fr);
		for (let t = 20; t <= skyBuildTotal(fr); t += 20) {
			const cur = skyBuildFrame(t, fr);
			expect(cur.band).toBeGreaterThanOrEqual(prev.band);
			expect(cur.laser).toBeGreaterThanOrEqual(prev.laser);
			cur.glyphs.forEach((g, i) => expect(g).toBeGreaterThanOrEqual(prev.glyphs[i]));
			prev = cur;
		}
	});

	it('brings a glyph in once the tracing laser has passed it', () => {
		if (SKY_BUILD.glyphs !== 'laser') return;
		const early = skyBuildFrame(SKY_BUILD.bandMs * 0.3, fr);
		expect(early.glyphs[0]).toBeGreaterThan(0);
		expect(early.glyphs[3]).toBe(0);
	});

	it('uses the owner’s timings: glyphs one after another from the Ascendant, 70 ms apart', () => {
		expect(SKY_BUILD).toMatchObject({ glyphs: 'stagger', bandMs: 1100, glyphStartMs: 250, glyphStaggerMs: 70, glyphMs: 450, glyphLift: 24, laserDelayMs: 1250, laserMs: 550 });
		// The second glyph round from the ASC (fraction 0.1) starts 70 ms after the first (fraction 0).
		const t = SKY_BUILD.glyphStartMs + SKY_BUILD.glyphStaggerMs + 1;
		const f = skyBuildFrame(t, fr);
		expect(f.glyphs[0]).toBeGreaterThan(0);
		expect(f.glyphs[1]).toBeGreaterThan(0);
		expect(f.glyphs[2]).toBe(0);
	});
});
