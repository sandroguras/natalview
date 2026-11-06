// Reference charts copied by hand from Astro.com (see docs/reference-charts-to-collect.md).
// Positions must match within 1 arcminute at the same UT moment.
import { beforeAll, describe, expect, it } from 'vitest';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { SIGN_NAMES_EN } from '$lib/astro/glyphs';
import { DEFAULT_SETTINGS, type BodyId, type HouseSystem } from '$lib/astro/types';
import charts from './charts.json';

interface ReferenceChart {
	label: string;
	jdUT: number;
	lat: number;
	lon: number;
	houseSystem: HouseSystem;
	/** e.g. "12°24' Gemini", as shown on Astro.com */
	expected: Partial<Record<BodyId, string>>;
}

const parse = (s: string) => {
	const m = s.match(/^(\d{1,2})°(\d{2})' (\w+)$/);
	if (!m) throw new Error(`Bad reference value "${s}": use the form 12°24' Gemini`);
	const sign = SIGN_NAMES_EN.indexOf(m[3]);
	if (sign < 0) throw new Error(`Unknown sign in "${s}"`);
	return sign * 30 + Number(m[1]) + Number(m[2]) / 60;
};
const diffArcmin = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180) * 60;

beforeAll(async () => {
	await initEphemeris();
});

describe('reference charts from Astro.com', () => {
	const list = charts as ReferenceChart[];
	it(`has ${list.length} reference charts`, () => expect(Array.isArray(list)).toBe(true));
	for (const ref of list) {
		it(ref.label, () => {
			const chart = buildChart({
				jdUT: ref.jdUT, lat: ref.lat, lon: ref.lon, timeKnown: true,
				settings: { ...DEFAULT_SETTINGS, houseSystem: ref.houseSystem }
			});
			for (const [id, value] of Object.entries(ref.expected)) {
				const p = chart.points.find((x) => x.id === id);
				expect(p, `${ref.label}: no ${id}`).toBeDefined();
				// Astro.com truncates to whole arcminutes, so allow 1′ plus the truncation.
				expect(diffArcmin(p!.lon, parse(value!)), `${ref.label} ${id}`).toBeLessThanOrEqual(1.01);
			}
		});
	}
});
