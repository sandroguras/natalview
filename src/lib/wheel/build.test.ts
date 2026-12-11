import { describe, expect, it } from 'vitest';
import { bearing, flight, pointFrame, spoke, turn } from './build';
import { polar } from './geometry';
import { pointWindow } from './timeline';

describe('wheel handoff', () => {
	it('keeps the zodiac in place when switching to the chart ascendant', () => {
		for (const asc of [0, 45, 187, 359]) {
			const idle = 1297;
			const initial = bearing(polar(25, 449, 0)) + idle;
			const cast = bearing(polar(25, 449, asc)) + turn(idle - asc);
			expect(turn(cast - initial)).toBeCloseTo(0);
		}
	});

	it('moves each preview mark onto its glyph before the mark disappears', () => {
		for (const index of [0, 6, 14]) {
			const target = { index, angle: -174 };
			const { start } = pointWindow(index, false);
			expect(flight(0, 898, 126, target)).toMatchObject({ radius: 126, angle: 898, opacity: 1 });
			for (const t of [start, start + 250, start + 500]) {
				const mark = flight(t, 898, 126, target);
				const glyph = pointFrame(t, index);
				expect(mark.radius).toBeCloseTo(357);
				expect(turn(mark.angle - target.angle - glyph.spin)).toBeCloseTo(0);
				expect(mark.opacity + glyph.opacity).toBeCloseTo(1);
			}
		}
	});

	it('aligns every petal with a different house after many turns', () => {
		const houses = Array.from({ length: 12 }, (_, i) => turn(120 + i * 30));
		const landings = houses.map((_, i) => turn(spoke(2400, -1600, i, 12, houses).angle));
		expect(new Set(landings)).toEqual(new Set(houses));
	});

	it('leaves no decoration for missing houses, absent points or skipped playback', () => {
		expect(spoke(Infinity, 20, 3, 8, [])).toMatchObject({ angle: 155, opacity: 0 });
		expect(flight(2200, 45, 297).opacity).toBe(0);
		expect(pointFrame(Infinity, 14).opacity).toBe(1);
	});
});
