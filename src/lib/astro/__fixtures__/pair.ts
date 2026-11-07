import { buildChart } from '../chart';
import { initEphemeris } from '../ephemeris';
import { julianDayUT } from '../julian';
import { DEFAULT_SETTINGS, type Chart } from '../types';
import type { ExportMeta } from '../../export/aiText';
import type { ShareState } from '../../share/link';

export interface PairFixture {
	pairA: Chart;
	pairB: Chart;
	pairBNoTime: Chart;
	metaA: ExportMeta;
	metaB: ExportMeta;
	metaBNoTime: ExportMeta;
	shareA: ShareState;
	shareB: ShareState;
}

let cached: Promise<PairFixture> | null = null;

/** Two invented people, built once. The ephemeris must be loaded before any chart exists, hence a function. */
export function pairFixture(): Promise<PairFixture> {
	cached ??= (async () => {
		await initEphemeris();
		const a = { lat: 50.4547, lon: 30.5238 };
		const b = { lat: 38.7167, lon: -9.1333 };
		const settings = DEFAULT_SETTINGS;
		const metaA: ExportMeta = {
			date: '1979-08-23', time: '14:30', offsetSeconds: 10800, tz: 'Europe/Kyiv',
			placeLabel: 'Kyiv, Kyiv City, Ukraine', ...a
		};
		const metaB: ExportMeta = {
			date: '1992-06-03', time: '07:40', offsetSeconds: 3600, tz: 'Europe/Lisbon',
			placeLabel: 'Lisbon, Lisbon, Portugal', ...b
		};
		const share = (m: ExportMeta, offsetMinutes: number, placeId: number): ShareState => ({
			v: 1, date: m.date, time: m.time, offsetMinutes, offsetSet: false, tz: m.tz, placeId,
			placeLabel: m.placeLabel, lat: m.lat, lon: m.lon, settings
		});
		return {
			pairA: buildChart({ jdUT: julianDayUT(1979, 8, 23, 11.5), ...a, timeKnown: true, settings }),
			pairB: buildChart({ jdUT: julianDayUT(1992, 6, 3, 6 + 40 / 60), ...b, timeKnown: true, settings }),
			pairBNoTime: buildChart({ jdUT: julianDayUT(1992, 6, 3, 11), ...b, timeKnown: false, settings }),
			metaA, metaB, metaBNoTime: { ...metaB, time: null },
			shareA: share(metaA, 180, 703448), shareB: share(metaB, 60, 2267057)
		};
	})();
	return cached;
}
