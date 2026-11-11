import { norm360 } from '../astro/format';
import { DASHA_ORDER } from './dasha';
import type { GrahaId } from './types';

export const NAKSHATRA_SPAN = 360 / 27;
export const PADA_SPAN = 360 / 108;

/** Tiny nudge so a longitude sitting on a border (13 deg 20 min) lands in the new part, not the old one. */
const EPS = 1e-9;

const wrap = (lon: number) => norm360(norm360(lon) + EPS);

/** Sidereal sign (0 = Aries ... 11 = Pisces), with the same border rule as the nakshatra, pada and navamsa. */
export function signOf(lon: number): number {
	return Math.floor(wrap(lon) / 30) % 12;
}

/** Nakshatra (0 = Ashwini ... 26 = Revati), pada 1 to 4, and how much of the nakshatra is already crossed. */
export function nakshatraOf(lon: number): { index: number; pada: 1 | 2 | 3 | 4; fraction: number } {
	const x = wrap(lon);
	const index = Math.floor(x / NAKSHATRA_SPAN);
	const inside = x - index * NAKSHATRA_SPAN;
	const pada = (Math.floor(inside / PADA_SPAN) + 1) as 1 | 2 | 3 | 4;
	return { index, pada, fraction: Math.max(0, inside - EPS) / NAKSHATRA_SPAN };
}

/** Navamsa sign (0 to 11): each pada is one navamsa, counted round the zodiac from Aries. */
export function navamsaSign(lon: number): number {
	return Math.floor(wrap(lon) / PADA_SPAN) % 12;
}

/** Vimshottari lord of a nakshatra; the nine lords repeat three times. */
export function nakshatraLord(index: number): GrahaId {
	return DASHA_ORDER[index % 9];
}
