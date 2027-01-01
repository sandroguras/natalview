// Secondary progressions and solar arc directions. Calculated on the device: nothing here is sent or logged.
//
// Progressed. One day of ephemeris time after birth stands for one tropical year of life. The chart is cast for that
// progressed instant at the birth place, so its angles and houses are quotidian: they turn once around the zodiac for
// about every year of life. Retrogrades are the real ones of that day.
//
// Solar arc. The distance the progressed Sun has moved from the natal Sun, added to every natal point and cusp. This is
// the Sun's true motion, not a mean rate. Both longitudes are read in the chart's own zodiac.
import { findAspects } from './aspects';
import { buildChart } from './chart';
import { bodyPosition } from './ephemeris';
import { norm360 } from './format';
import { elementOf, modeOf } from './glyphs';
import type { BodyId, Chart, Element, Mode, Point } from './types';

export type DirectionMode = 'progressed' | 'arc';

export interface Directions {
	/**
	 * Speeds are in degrees per progressed day, which is per year of life. `input.jdUT` is the progressed instant of a
	 * progressed chart. A directed chart belongs to no instant of its own, so it keeps the natal input.
	 */
	chart: Chart;
	/** Julian Day (UT) of the progressed instant. */
	progressedJD: number;
	/** Solar arc in degrees, from 0 up to 360. */
	arc: number;
}

/** Days of life for each ephemeris day: the mean tropical year. */
const YEAR_DAYS = 365.2422;

export function progressedInstant(birth: number, target: number): number {
	return birth + (target - birth) / YEAR_DAYS;
}

/** The natal chart turned by the arc. Every point moves at the progressed Sun's speed, so none is retrograde. */
function directedChart(natal: Chart, arc: number, speed: number): Chart {
	const points = natal.points.map((p): Point => {
		const lon = norm360(p.lon + arc);
		// The cusps turn with the points, so each point keeps its natal house.
		return { id: p.id, lon, speed, retrograde: false, sign: Math.floor(lon / 30) % 12, house: p.house };
	});
	const elements: Record<Element, BodyId[]> = { fire: [], earth: [], air: [], water: [] };
	const modes: Record<Mode, BodyId[]> = { cardinal: [], fixed: [], mutable: [] };
	for (const p of points) {
		elements[elementOf(p.sign)].push(p.id);
		modes[modeOf(p.sign)].push(p.id);
	}
	return {
		input: natal.input,
		points,
		cusps: natal.cusps?.map((cusp) => norm360(cusp + arc)) ?? null,
		houseSystemUsed: natal.houseSystemUsed,
		// With one speed for all, the distances are fixed and no aspect is applying.
		aspects: findAspects(points, natal.input.settings.advanced),
		elements,
		modes,
		moonUncertain: natal.moonUncertain
	};
}

/**
 * The progressed or solar arc chart for a moment of life (`target`, Julian Day UT). Throws a RangeError before birth.
 * Needs `initEphemeris()` first. Without a birth time there are no angles or houses, as in the natal chart.
 */
export function directionsAt(natal: Chart, target: number, mode: DirectionMode): Directions {
	const birth = natal.input.jdUT;
	if (!Number.isFinite(target)) throw new RangeError('target must be a finite Julian day');
	if (target < birth) throw new RangeError('target must not be before birth');
	const natalSun = natal.points.find((p) => p.id === 'sun');
	if (!natalSun) throw new Error('The natal chart has no Sun');

	const progressedJD = progressedInstant(birth, target);
	const sun = bodyPosition(progressedJD, 'sun', natal.input.settings.zodiac);
	const arc = norm360(sun.lon - natalSun.lon);
	const chart =
		mode === 'progressed'
			? buildChart({ ...natal.input, jdUT: progressedJD })
			: directedChart(natal, arc, sun.speed);
	return { chart, progressedJD, arc };
}
