import { beforeAll, describe, expect, it } from 'vitest';
import { noonJd, transitTestChart } from './__fixtures__/transitChart';
import { bodyPosition, houseData, initEphemeris } from './ephemeris';
import { searchElection } from './election';
import { MINUTE, selectableMinutes } from './electionMinutes';
import { toMinute } from './profectionCursor';
import { norm360 } from './format';

beforeAll(async () => {
	await initEphemeris();
});

describe('Selectable election windows', () => {
	const start = noonJd('2024-04-08');
	it('excludes the exact end, skips gaps between minutes and preserves isolated matches', () => {
		const m = MINUTE;
		const windows = selectableMinutes([
			{ start, end: start + 2 * m },
			{ start: start + 2.2 * m, end: start + 2.8 * m },
			{ start: start + 3.2 * m, end: start + 4.01 * m }
		]);
		expect(windows.map((w) => [toMinute(w.first), toMinute(w.last)])).toEqual([
			['2024-04-08T12:00', '2024-04-08T12:01'],
			['2024-04-08T12:04', '2024-04-08T12:04']
		]);
	});
	it.each(['tropical', 'sidereal-lahiri'] as const)(
		'matches a direct minute scan across the new moon in %s',
		async (zodiac) => {
			const chart = transitTestChart(false, zodiac);
			const { lat, lon } = chart.input;
			const control = { signal: new AbortController().signal, progress: () => {} };
			const range = { start, end: start + 1 };
			const phase = await searchElection(
				chart,
				range,
				[
					{ kind: 'phase', waxing: true },
					{ kind: 'aspect', body: 'moon', other: 'sun', angle: 0, orb: 2 }
				],
				control
			);
			const local = await searchElection(
				chart,
				range,
				[
					{ kind: 'house', body: 'sun', house: 10 },
					{ kind: 'horizon', body: 'sun', above: true }
				],
				control
			);
			const expectedPhase: string[] = [],
				expectedLocal: string[] = [];
			for (let i = 0; i < 1440; i++) {
				const jd = start + i * MINUTE;
				const sun = bodyPosition(jd, 'sun', zodiac).lon;
				const moon = bodyPosition(jd, 'moon', zodiac).lon;
				if (norm360(moon - sun) <= 2) expectedPhase.push(toMinute(jd));
				// At this location on this date the 10th whole-sign house is entirely above the horizon.
				const asc = houseData(jd, lat, lon, 'whole-sign', zodiac).asc;
				if ((Math.floor(sun / 30) - Math.floor(asc / 30) + 12) % 12 === 9) expectedLocal.push(toMinute(jd));
			}
			const minutes = (windows: typeof local) =>
				selectableMinutes(windows).flatMap(({ first, last }) =>
					Array.from({ length: Math.round((last - first) / MINUTE) + 1 }, (_, i) =>
						toMinute(first + i * MINUTE)
					)
				);
			expect(expectedPhase.length).toBeGreaterThan(0);
			expect(expectedLocal.length).toBeGreaterThan(0);
			expect(minutes(phase)).toEqual(expectedPhase);
			expect(minutes(local)).toEqual(expectedLocal);
		}
	);
});
