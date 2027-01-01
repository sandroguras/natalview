import type { Planet } from './electionTypes';
import type SwissEph from 'swisseph-wasm';
import { loadNatal, type NatalEngine } from './sizuste';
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
const SEFLG_HELCTR = 8;
const SEFLG_TRUEPOS = 16;
const SEFLG_XYZ = 4096;
const SE_EARTH = 14;
const SE_SIDM_LAHIRI = 1;
/** Placidus and Koch are undefined near the poles; above this latitude we use Porphyry. */
const POLAR_LATITUDE = 66.5;

let swe: SwissEph | null = null;
let loading: Promise<void> | null = null;

let natal: NatalEngine | undefined;
let pending: Promise<void> | undefined;

// UT 1900-01-01 inclusive through 2101-01-01 exclusive. Decide on every call,
// including samples in transit searches and both people in a comparison.
function primary(jd: number) {
	return jd >= 2415020.5 && jd < 2488434.5 ? natal : undefined;
}

/** Prepare a supported chart. If its table is unavailable, finish on Swiss.
 * Keep a working fallback stable for the page so later samples cannot change engines. */
export function initNatal(): Promise<void> {
	return (pending ??= loadNatal()
		.then((engine) => {
			natal = engine;
		}, initSwiss)
		.catch((error: unknown) => {
			pending = undefined;
			throw error;
		}));
}

type ChartSource = { date: string; place: { lat: number; lon: number } | null };

/** Local days can cross a UT boundary. Leave room for the whole Vedic day,
 * timezone offsets, and the transit timeline around the current date. */
export function initCharts(...charts: ChartSource[]): Promise<void> {
	const year = new Date().getUTCFullYear();
	const outside = charts.some(
		({ date, place }) =>
			(date.length === 10 && (date < '1900-01-03' || date > '2100-12-29')) ||
			(place && (Math.abs(place.lat) >= 90 || Math.abs(place.lon) > 180))
	);
	return outside || year < 1904 || year > 2096 ? initEphemeris() : initNatal();
}

/** Unrestricted callers (including maps) can use every synchronous method. */
export async function initEphemeris(): Promise<void> {
	await Promise.all([initNatal(), initSwiss()]);
}

function initSwiss(): Promise<void> {
	if (!loading) {
		loading = (async () => {
			const { default: SwissEph } = await import('swisseph-wasm');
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
	const model = primary(jdUT);
	if (model) return model.bodyPosition(jdUT, body, zodiac);
	return swissPosition(jdUT, body, zodiac);
}

/** Stick to one clock and model for an entire root search. */
export function positionsFor(from: number, to: number): typeof bodyPosition {
	return primary(from) && primary(to) ? bodyPosition : swissPosition;
}

/** Long-running return searches can reach dates outside the original chart's range. */
export async function preparePositionsFor(from: number, to: number): Promise<typeof bodyPosition> {
	const position = positionsFor(from, to);
	if (position === swissPosition) await initSwiss();
	return position;
}

function swissPosition(jdUT: number, body: SweBody, zodiac: Zodiac) {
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

export type OrbitBody = 'earth' | Exclude<Planet, 'sun' | 'moon'>;

/**
 * Where a planet or the Earth really is around the Sun at that moment, without light-time or aberration: position in AU
 * and velocity in AU per day, in the tropical ecliptic of date (x to 0° Aries, z to the ecliptic's north).
 */
export function heliocentricState(
	jdUT: number,
	body: OrbitBody
): { position: [number, number, number]; velocity: [number, number, number] } {
	const id = body === 'earth' ? SE_EARTH : SWE_ID[body];
	const r = engine().calc_ut(jdUT, id, SEFLG_SWIEPH | SEFLG_SPEED | SEFLG_HELCTR | SEFLG_TRUEPOS | SEFLG_XYZ);
	return { position: [r[0], r[1], r[2]], velocity: [r[3], r[4], r[5]] };
}

// Swiss pheno_ut attribute 1 is the illuminated fraction of the apparent disc.
export function lunarIllumination(jdUT: number): number {
	const fraction = engine().pheno_ut(jdUT, SWE_ID.moon, SEFLG_SWIEPH)?.[1];
	if (fraction === undefined || !(fraction >= 0 && fraction <= 1)) throw new Error('No lunar illumination');
	return fraction;
}

export type EclipseKind = 'partial' | 'total' | 'annular' | 'hybrid' | 'penumbral';

/** Swiss Ephemeris' eclipse type bits. Hybrid (annular-total) comes first, so it wins over the two it is made of. */
const ECLIPSE_KINDS: readonly [number, EclipseKind][] = [
	[32, 'hybrid'],
	[4, 'total'],
	[8, 'annular'],
	[16, 'partial'],
	[64, 'penumbral']
];

/**
 * The next solar ('sun') or lunar ('moon') eclipse anywhere on Earth: its kind and the moment of its maximum (UT). One
 * within a few seconds of the start is passed over, so start earlier to include it.
 */
export function nextEclipse(jdUT: number, body: 'sun' | 'moon'): { jd: number; kind: EclipseKind } {
	// Type 0 asks for every kind. The search takes the ephemeris flag only: the zodiac has no part in it.
	const found =
		body === 'sun'
			? engine().sol_eclipse_when_glob(jdUT, SEFLG_SWIEPH, 0, 0)
			: engine().lun_eclipse_when(jdUT, SEFLG_SWIEPH, 0, 0);
	const kind = found && ECLIPSE_KINDS.find(([bit]) => found.retFlag & bit)?.[1];
	if (!found || !kind) throw new Error(`Eclipse search failed for ${body}`);
	return { jd: found.tret[0], kind };
}

/** Greenwich apparent sidereal time, in degrees. */
export function siderealTimeDeg(jdUT: number): number {
	return norm(engine().sidtime(jdUT) * 15);
}

/** ΔT (TT − UT) in seconds, using the same clock as the longitude calculation. */
export function deltaTSeconds(jdUT: number): number {
	const model = primary(jdUT);
	if (model) return (model.julianTT(jdUT) - jdUT) * 86400;
	return engine().deltat(jdUT) * 86400;
}

export function houseData(
	jdUT: number,
	lat: number,
	lon: number,
	system: HouseSystem,
	zodiac: Zodiac,
	// Sizuste provides a one-minute extension for chart angle differentiation.
	chartEpoch = jdUT
): { cusps: number[]; asc: number; mc: number; vertex: number; systemUsed: HouseSystem } {
	const model = primary(chartEpoch);
	if (model && Math.abs(lat) < 90 && Math.abs(lon) <= 180) return model.houseData(jdUT, lat, lon, system, zodiac);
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
