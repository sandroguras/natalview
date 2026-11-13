// An invented birth (never a real person's): 17 March 1994, 07:40 UT, Berlin's coordinates.
import { buildChart } from '../chart';
import { julianDayUT } from '../julian';
import { DEFAULT_SETTINGS, type Chart, type Zodiac } from '../types';

export const TRANSIT_TEST_BIRTH_JD = julianDayUT(1994, 3, 17, 7 + 40 / 60);

/** The transit tests' chart. Needs `initEphemeris()` first. */
export function transitTestChart(timeKnown = true, zodiac: Zodiac = 'tropical'): Chart {
	return buildChart({ jdUT: TRANSIT_TEST_BIRTH_JD, lat: 52.52, lon: 13.405, timeKnown, settings: { ...DEFAULT_SETTINGS, zodiac } });
}

/** Julian Day of a calendar date at 12:00 UT ("YYYY-MM-DD"). */
export function noonJd(date: string): number {
	const [y, m, d] = date.split('-').map(Number);
	return julianDayUT(y, m, d, 12);
}
