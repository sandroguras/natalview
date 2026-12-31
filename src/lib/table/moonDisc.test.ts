import { expect, it } from 'vitest';
import { moonDisc } from './moonDisc';

it('shows new, quarter and full illumination across the zodiac seam', () => {
	for (const [longitude, fraction] of [
		[350, 0],
		[80, 0.5],
		[170, 1],
		[260, 0.5]
	]) {
		const disc = moonDisc(longitude, 350);
		expect(disc.illuminated).toBeCloseTo(fraction);
		expect(disc.lit).not.toContain('NaN');
	}
});
it('mirrors opposite phases of equal illumination', () => {
	const before = moonDisc(325, 10);
	const after = moonDisc(55, 10);
	expect(before.illuminated).toBeCloseTo(after.illuminated);
	expect(before.waxing).toBe(false);
	expect(after.waxing).toBe(true);
	expect(before.lit).toBe(after.lit);
});
