import { describe, expect, it, vi } from 'vitest';
import { loadNatal } from './sizuste';
import { julianDayUT } from './julian';

const start = julianDayUT(1900, 1, 1, 0);
const end = julianDayUT(2101, 1, 1, 0);

describe('Sizuste and Swiss routing', () => {
	it('uses the pinned model for supported natal work without initializing Swiss', async () => {
		const primary = await loadNatal();
		const { initNatal, bodyPosition, houseData, deltaTSeconds } = await import('./ephemeris');
		await Promise.all([initNatal(), initNatal()]);
		for (const jd of [start, 2451545, end - 1 / 86400]) {
			for (const zodiac of ['tropical', 'sidereal-lahiri'] as const) {
				for (const body of ['moon', 'pluto', 'true-node', 'mean-lilith', 'chiron', 'juno'] as const)
					expect(bodyPosition(jd, body, zodiac)).toEqual(primary.bodyPosition(jd, body, zodiac));
				expect(houseData(jd, 37, -33, 'placidus', zodiac)).toEqual(
					primary.houseData(jd, 37, -33, 'placidus', zodiac)
				);
			}
			expect(deltaTSeconds(jd)).toBeCloseTo((primary.julianTT(jd) - jd) * 86400, 6);
		}
		const { buildChart } = await import('./chart');
		const { DEFAULT_SETTINGS } = await import('./types');
		const chart = buildChart({
			jdUT: end - 1 / 86400,
			lat: 37,
			lon: -33,
			settings: DEFAULT_SETTINGS,
			timeKnown: true
		});
		expect(chart.points.every((p) => Number.isFinite(p.speed))).toBe(true);
		const { crossCheck } = await import('./crosscheck');
		for (const jd of [start + 2, 2451545, end - 2]) expect(crossCheck(jd).ok).toBe(true);
	});
	it('prepares Swiss before a mixed pair and keeps one engine across a transit search', async () => {
		vi.resetModules();
		const { initCharts, positionsFor, bodyPosition } = await import('./ephemeris');
		await initCharts({ date: '2000-01-01', place: null });
		expect(() => bodyPosition(start - 0.1, 'moon', 'tropical')).toThrow('not initialised');
		await initCharts({ date: '2000-01-01', place: null }, { date: '1900-01-01', place: { lat: 35, lon: 139 } });
		const search = positionsFor(start - 1, start + 1);
		expect(search(start - 0.1, 'moon', 'tropical')).toEqual(bodyPosition(start - 0.1, 'moon', 'tropical'));
		expect(search(start + 0.1, 'moon', 'tropical')).not.toEqual(bodyPosition(start + 0.1, 'moon', 'tropical'));
	});
	it('keeps the API and map available on both sides of the range', async () => {
		const { initEphemeris, bodyPosition, houseData, equatorialPosition, siderealTimeDeg } =
			await import('./ephemeris');
		await initEphemeris();
		const { default: Swiss } = await import('swisseph-wasm');
		const reference = new Swiss();
		await reference.initSwissEph();
		for (const jd of [start - 0.25, end, julianDayUT(2399, 1, 1, 12)]) {
			const result = bodyPosition(jd, 'moon', 'tropical');
			expect(result.lon).toBeCloseTo(reference.calc_ut(jd, 1, 258)[0], 10);
			expect(houseData(jd, 47, 28, 'equal', 'tropical').cusps).toHaveLength(12);
		}
		expect(Number.isFinite(equatorialPosition(2451545, 'sun').ra)).toBe(true);
		expect(Number.isFinite(siderealTimeDeg(2451545))).toBe(true);
	});
	it('falls back when the Sizuste table fails to load', async () => {
		vi.resetModules();
		vi.doMock('./sizuste', () => ({ loadNatal: () => Promise.reject(new Error('unavailable')) }));
		try {
			const { initNatal, bodyPosition } = await import('./ephemeris');
			await initNatal();
			expect(bodyPosition(2451545, 'sun', 'tropical').lon).toBeCloseTo(280.37, 1);
		} finally {
			vi.doUnmock('./sizuste');
			vi.resetModules();
		}
	});
});
