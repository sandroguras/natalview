import { houseData } from '$lib/astro/ephemeris';
import { lineDistance, type GeoPoint, type MapLine } from '$lib/astro/lines';
import type { Zodiac } from '$lib/astro/types';

/** How far a line still counts for a place, and the distance under which it is read as strong. */
export const NEAR_KM = 700;
export const STRONG_KM = 300;

export interface NearLine {
	line: MapLine;
	/** Rounded to 10 km: the lines themselves move about 28 km for each minute of birth time. */
	km: number;
	side: 'east' | 'west';
	strong: boolean;
}

/** The lines within NEAR_KM of a place, nearest first. */
export function linesNear(lines: MapLine[], p: GeoPoint): NearLine[] {
	return lines
		.map((line) => ({ line, ...lineDistance(p, line) }))
		.filter((d) => d.km <= NEAR_KM)
		.sort((a, b) => a.km - b.km)
		.map((d) => {
			// Strength follows the distance shown, so "300 km" never reads strong one time and felt the next.
			const km = Math.round(d.km / 10) * 10;
			return { line: d.line, km, side: d.side, strong: km < STRONG_KM };
		});
}

/** The chart's Rising and Midheaven signs (0 = Aries) as they would be at a place: the relocated chart's angles. */
export function anglesAt(jdUT: number, p: GeoPoint, zodiac: Zodiac): { rising: number; mc: number } {
	const h = houseData(jdUT, p.lat, p.lon, 'placidus', zodiac);
	return { rising: Math.floor(h.asc / 30) % 12, mc: Math.floor(h.mc / 30) % 12 };
}
