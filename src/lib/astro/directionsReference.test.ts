import { beforeAll, describe, expect, it } from 'vitest';
import horizons from '../../../tests/fixtures/horizons.json';
import { buildChart } from './chart';
import { directionsAt } from './directions';
import { initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';
import { DEFAULT_SETTINGS, type Chart } from './types';

// Two independent Horizons epochs separated by 143 days and 57 minutes.
// At 365.2422 elapsed days per ephemeris day, the second is reached at the UTC instant below.
const birth = julianDayUT(1999, 8, 11, 11 + 3 / 60);
const target = julianDayUT(2142, 8, 25, 13 + 15 / 60 + 37.764 / 3600);
const first = horizons.filter((row) => row.instant === '1999-08-11 11:03');
const second = horizons.filter((row) => row.instant === '2000-01-01 12:00');
const error = (actual: number, expected: number) => Math.abs(((actual - expected + 540) % 360) - 180) * 3600;
function longitude(chart: Chart, body: string) {
	const point = chart.points.find((p) => p.id === body);
	if (!point) throw new Error(body);
	return point.lon;
}

describe('Directed positions against the JPL Horizons fixtures', () => {
	let progressed: Chart;
	let directed: Chart;
	beforeAll(async () => {
		await initEphemeris();
		const natal = buildChart({ jdUT: birth, lat: 0, lon: 0, timeKnown: false, settings: DEFAULT_SETTINGS });
		progressed = directionsAt(natal, target, 'progressed').chart;
		directed = directionsAt(natal, target, 'arc').chart;
	});
	it('uses both independent Sun positions', () => {
		expect(first).toHaveLength(10);
		expect(second.find((r) => r.body === 'sun')).toBeDefined();
	});
	for (const { body, lon } of first) {
		it(body, () => {
			const expected = second.find((r) => r.body === body);
			const sun0 = first.find((r) => r.body === 'sun');
			const sun1 = second.find((r) => r.body === 'sun');
			if (!expected || !sun0 || !sun1) throw new Error('Missing Horizons reference');
			const tolerance = body === 'moon' ? 2 : 1;
			expect(error(longitude(progressed, body), expected.lon)).toBeLessThan(tolerance);
			// The directed position combines three independent longitudes, each with its own tolerance.
			expect(error(longitude(directed, body), lon + sun1.lon - sun0.lon)).toBeLessThan(tolerance + 2);
		});
	}
});
