import SwissEph from 'swisseph-wasm';
import type { AsteroidId, HouseSystem, Zodiac } from './types';

export type SweBody =
	| 'sun'
	| 'moon'
	| 'mercury'
	| 'venus'
	| 'mars'
	| 'jupiter'
	| 'saturn'
	| 'uranus'
	| 'neptune'
	| 'pluto'
	| 'true-node'
	| 'mean-node'
	| 'mean-lilith'
	| 'chiron'
	| AsteroidId;

const SWE_ID: Record<SweBody, number> = {
	sun: 0,
	moon: 1,
	mercury: 2,
	venus: 3,
	mars: 4,
	jupiter: 5,
	saturn: 6,
	uranus: 7,
	neptune: 8,
	pluto: 9,
	'mean-node': 10,
	'true-node': 11,
	'mean-lilith': 12,
	chiron: 15,
	ceres: 17,
	pallas: 18,
	juno: 19,
	vesta: 20
};
const HOUSE_LETTER: Record<HouseSystem, string> = {
	placidus: 'P',
	'whole-sign': 'W',
	koch: 'K',
	equal: 'E',
	porphyry: 'O',
	regiomontanus: 'R',
	campanus: 'C'
};
const SEFLG_SWIEPH = 2;
const SEFLG_SPEED = 256;
const SEFLG_SIDEREAL = 65536;
const SEFLG_EQUATORIAL = 2048;
const SE_SIDM_LAHIRI = 1;
/** Placidus and Koch are undefined near the poles; above this latitude we use Porphyry. */
const POLAR_LATITUDE = 66.5;

let swe: SwissEph | null = null;
let loading: Promise<void> | null = null;

export function initEphemeris(): Promise<void> {
	if (!loading) {
		loading = (async () => {
			const instance = new SwissEph();
			await instance.initSwissEph();
			instance.set_sid_mode(SE_SIDM_LAHIRI, 0, 0);
			swe = instance;
		})().catch((err) => {
			// A failed load must not stick: the next call retries.
			loading = null;
			throw err;
		});
	}
	return loading;
}

function engine(): SwissEph {
	if (!swe) throw new Error('Ephemeris not initialised: await initEphemeris() first');
	return swe;
}

const flags = (zodiac: Zodiac) => (zodiac === 'sidereal-lahiri' ? SEFLG_SIDEREAL : 0);
const norm = (x: number) => ((x % 360) + 360) % 360;

export function bodyPosition(jdUT: number, body: SweBody, zodiac: Zodiac): { lon: number; speed: number } {
	const r = engine().calc_ut(jdUT, SWE_ID[body], SEFLG_SWIEPH | SEFLG_SPEED | flags(zodiac));
	return { lon: norm(r[0]), speed: r[3] };
}

/**
 * Where a body is on the sky's equator: right ascension and declination in degrees, apparent, of date. Independent
 * of the zodiac: these are the body's real place in the sky, which is what the astrocartography lines follow.
 */
export function equatorialPosition(jdUT: number, body: SweBody): { ra: number; dec: number } {
	const r = engine().calc_ut(jdUT, SWE_ID[body], SEFLG_SWIEPH | SEFLG_EQUATORIAL);
	return { ra: norm(r[0]), dec: r[1] };
}

/** Greenwich apparent sidereal time, in degrees. */
export function siderealTimeDeg(jdUT: number): number {
	return norm(engine().sidtime(jdUT) * 15);
}

/** ΔT (TT − UT) in seconds, as Swiss Ephemeris models it. */
export function deltaTSeconds(jdUT: number): number {
	return engine().deltat(jdUT) * 86400;
}

export function houseData(
	jdUT: number,
	lat: number,
	lon: number,
	system: HouseSystem,
	zodiac: Zodiac
): { cusps: number[]; asc: number; mc: number; vertex: number; systemUsed: HouseSystem } {
	const systemUsed: HouseSystem =
		(system === 'placidus' || system === 'koch') && Math.abs(lat) >= POLAR_LATITUDE ? 'porphyry' : system;
	const { cusps, ascmc } = engine().houses_ex(jdUT, flags(zodiac), lat, lon, HOUSE_LETTER[systemUsed]);
	return {
		cusps: Array.from(cusps.slice(1, 13), norm),
		asc: norm(ascmc[0]),
		mc: norm(ascmc[1]),
		vertex: norm(ascmc[3]),
		systemUsed
	};
}
