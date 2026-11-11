import { nakshatraOf } from './nakshatra';
import type { GrahaId } from './types';

/** Vimshottari order of the nine period lords. */
export const DASHA_ORDER: GrahaId[] = ['ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury'];

export const DASHA_YEARS: Record<GrahaId, number> = {
	ketu: 7, venus: 20, sun: 6, moon: 10, mars: 7, rahu: 18, jupiter: 16, saturn: 19, mercury: 17
};

/** Length of a dasha year in days. */
export const DASHA_YEAR_DAYS = 365.25;

export interface Antar { lord: GrahaId; startJd: number; endJd: number }
export interface Maha { lord: GrahaId; startJd: number; endJd: number; antar: Antar[] }

/**
 * The nine mahadashas around birth. The first belongs to the Moon's nakshatra lord and began before birth,
 * by the part of the nakshatra the Moon has already crossed.
 */
export function buildDasha(moonLon: number, birthJd: number): Maha[] {
	const { index, fraction } = nakshatraOf(moonLon);
	const first = DASHA_ORDER.indexOf(DASHA_ORDER[index % 9]);
	let start = birthJd - fraction * DASHA_YEARS[DASHA_ORDER[first]] * DASHA_YEAR_DAYS;
	const mahas: Maha[] = [];
	for (let i = 0; i < 9; i++) {
		const lord = DASHA_ORDER[(first + i) % 9];
		const mahaYears = DASHA_YEARS[lord];
		const end = start + mahaYears * DASHA_YEAR_DAYS;
		const antar: Antar[] = [];
		let a = start;
		for (let j = 0; j < 9; j++) {
			const antarLord = DASHA_ORDER[(first + i + j) % 9];
			// The last one ends exactly on the maha end, so rounding never leaves a gap.
			const b = j === 8 ? end : a + (mahaYears * DASHA_YEARS[antarLord] / 120) * DASHA_YEAR_DAYS;
			antar.push({ lord: antarLord, startJd: a, endJd: b });
			a = b;
		}
		mahas.push({ lord, startJd: start, endJd: end, antar });
		start = end;
	}
	return mahas;
}

/** The maha and antar running at a moment, or null outside the 120 years. */
export function currentPeriod(mahas: Maha[], nowJd: number): { maha: Maha; antar: Antar } | null {
	for (const maha of mahas) {
		if (nowJd < maha.startJd || nowJd >= maha.endJd) continue;
		const antar = maha.antar.find((x) => nowJd >= x.startJd && nowJd < x.endJd);
		return antar ? { maha, antar } : null;
	}
	return null;
}

/**
 * Time left until a period ends, rounded down: `years` is the whole years left and `months` is ALL the whole months
 * left (500 days give 1 year and 16 months, not 1 year and 4 months). Never negative.
 */
export function roundedLeft(endJd: number, nowJd: number): { years: number; months: number } {
	const days = Math.max(0, endJd - nowJd);
	return { years: Math.floor(days / DASHA_YEAR_DAYS), months: Math.floor(days / (DASHA_YEAR_DAYS / 12)) };
}
