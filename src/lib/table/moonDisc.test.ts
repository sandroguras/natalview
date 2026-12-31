import { Body, Illumination } from 'astronomy-engine';
import { initEphemeris, lunarIllumination } from '$lib/astro/ephemeris';
import { expect, it } from 'vitest';
import { moonDisc } from './moonDisc';

it('shows new, quarter and full illumination across the zodiac seam', () => {
	for (const [longitude, fraction] of [
		[350, 0],
		[80, 0.5],
		[170, 1],
		[260, 0.5]
	]) {
		const disc = moonDisc(longitude, 350, fraction);
		expect(disc.waxing).toBe(longitude === 350 || longitude === 80);
		expect(disc.lit).toContain(fraction === 0.5 ? 'A0.00' : 'A44.00');
		expect(disc.lit).not.toContain('NaN');
	}
});
it('mirrors opposite phases of equal illumination', () => {
	const before = moonDisc(325, 10, 0.15);
	const after = moonDisc(55, 10, 0.15);
	expect(before.illuminated).toBeCloseTo(after.illuminated);
	expect(before.waxing).toBe(false);
	expect(after.waxing).toBe(true);
	expect(before.lit).toBe(after.lit);
});

it('matches an independent geocentric illumination calculation across a lunation', async () => {
	await initEphemeris();
	for (let jd = 2461405; jd <= 2461435; jd += 0.5) {
		const reference = Illumination(Body.Moon, new Date((jd - 2440587.5) * 86400000));
		expect(Math.abs(lunarIllumination(jd) - reference.phase_fraction)).toBeLessThan(0.0005);
	}
});
