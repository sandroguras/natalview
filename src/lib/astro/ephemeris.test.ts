import { beforeAll, describe, expect, it } from 'vitest';
import horizons from '../../../tests/fixtures/horizons.json';
import { bodyPosition, houseData, initEphemeris, type SweBody } from './ephemeris';
import { julianDayUT } from './julian';

const diffDeg = (a: number, b: number) => ((a - b + 540) % 360) - 180;
const jdOf = (instant: string) => {
	const [d, t] = instant.split(' ');
	const [y, m, day] = d.split('-').map(Number);
	const [h, min] = t.split(':').map(Number);
	return julianDayUT(y, m, day, h + min / 60);
};

beforeAll(async () => {
	await initEphemeris();
});

describe('bodyPosition against JPL Horizons', () => {
	// Instants after 2026 use an extrapolated ΔT (TT − UT). Swiss Ephemeris and Horizons extrapolate it
	// differently (tens of seconds by 2100), which moves the fast Moon by several arcseconds in UT even though
	// both ephemerides agree to 0.2″ in TT. Birth charts are in the past, so future rows get a ΔT allowance.
	for (const row of horizons as { instant: string; body: SweBody; lon: number }[]) {
		const future = Number(row.instant.slice(0, 4)) > 2026;
		const arcsec = row.body === 'moon' ? (future ? 15 : 2) : future ? 2 : 1;
		const limit = arcsec / 3600;
		it(`${row.body} at ${row.instant} within ${arcsec}″`, () => {
			const { lon } = bodyPosition(jdOf(row.instant), row.body, 'tropical');
			expect(Math.abs(diffDeg(lon, row.lon))).toBeLessThan(limit);
		});
	}
});

describe('houseData', () => {
	const jd = julianDayUT(2000, 1, 1, 12);

	it('returns 12 Placidus cusps starting at the ASC with cusp 10 at the MC', () => {
		const h = houseData(jd, 51.5074, -0.1278, 'placidus', 'tropical');
		expect(h.cusps).toHaveLength(12);
		expect(h.cusps[0]).toBeCloseTo(h.asc, 9);
		expect(h.cusps[9]).toBeCloseTo(h.mc, 9);
		expect(h.systemUsed).toBe('placidus');
	});

	it('falls back to Porphyry above the Arctic Circle', () => {
		const h = houseData(jd, 69.6492, 18.9553, 'placidus', 'tropical');
		expect(h.systemUsed).toBe('porphyry');
		expect(h.cusps).toHaveLength(12);
	});
});

describe('sidereal zodiac', () => {
	it('shifts the Sun by the Lahiri ayanamsa (23–25° around 2000)', () => {
		const jd = julianDayUT(2000, 1, 1, 12);
		const shift = diffDeg(bodyPosition(jd, 'sun', 'tropical').lon, bodyPosition(jd, 'sun', 'sidereal-lahiri').lon);
		expect(shift).toBeGreaterThan(23);
		expect(shift).toBeLessThan(25);
	});
});
