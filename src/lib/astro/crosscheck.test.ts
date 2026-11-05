import { beforeAll, describe, expect, it } from 'vitest';
import horizons from '../../../tests/fixtures/horizons.json';
import { crossCheck } from './crosscheck';
import { initEphemeris } from './ephemeris';
import { julianDayUT } from './julian';

const instants = [...new Set((horizons as { instant: string }[]).map((r) => r.instant))];
const jdOf = (instant: string) => {
	const [d, t] = instant.split(' ');
	const [y, m, day] = d.split('-').map(Number);
	const [h, min] = t.split(':').map(Number);
	return julianDayUT(y, m, day, h + min / 60);
};

beforeAll(async () => {
	await initEphemeris();
});

describe('crossCheck', () => {
	for (const instant of instants) {
		it(`agrees within 1′ at ${instant}`, () => {
			const r = crossCheck(jdOf(instant));
			expect(r.ok).toBe(true);
			expect(r.diffArcmin).toBeLessThan(1);
		});
	}

	it('reports the body that disagrees', () => {
		const r = crossCheck(jdOf('2000-01-01 12:00'), { body: 'mars', degrees: 0.05 });
		expect(r.ok).toBe(false);
		expect(r.worst).toBe('mars');
		expect(r.diffArcmin).toBeCloseTo(3, 0);
	});
});
