import type { Planet } from './electionTypes';

import { loadNatal, loadExtended, type NatalEngine } from './sizuste';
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
export {
	deltaTSeconds,
	heliocentricState,
	lunarIllumination,
	siderealTimeDeg
} from '../../../scripts/phase10/model.mjs';
export type OrbitBody = 'earth' | Exclude<Planet, 'sun' | 'moon'>;
export type EclipseKind = 'partial' | 'total' | 'annular' | 'hybrid' | 'penumbral';
let active: NatalEngine | undefined;
let natal: Promise<void> | undefined, extended: Promise<void> | undefined;
export function initNatal(): Promise<void> {
	if (active) return Promise.resolve();
	return (natal ??= loadNatal()
		.then((model) => {
			active ??= model;
		})
		.catch((error) => {
			natal = undefined;
			throw error;
		}));
}
export function initEphemeris(): Promise<void> {
	return (extended ??= loadExtended()
		.then((model) => {
			active = model;
		})
		.catch((error) => {
			extended = undefined;
			throw error;
		}));
}
type ChartSource = { date: string; place: { lat: number; lon: number } | null };
// Leave a margin for the 30-day blend, timezone conversions and transit searches.
export function initCharts(...charts: ChartSource[]) {
	return new Date().getUTCFullYear() >= 2194 || charts.some((c) => c.date >= '2198-12-01')
		? initEphemeris()
		: initNatal();
}
function engine() {
	if (!active) throw Error('Sizuste not initialised');
	return active;
}
export function bodyPosition(jd: number, body: SweBody, zodiac: Zodiac) {
	return engine().bodyPosition(jd, body, zodiac);
}
export function positionsFor(from: number, to: number): typeof bodyPosition {
	if (!Number.isFinite(from + to)) throw RangeError('Invalid search bounds');
	return engine().bodyPosition.bind(engine());
}
export async function preparePositionsFor(from: number, to: number) {
	if (Math.max(from, to) >= 2524197.5) await initEphemeris();
	else await initNatal();
	return positionsFor(from, to);
}
export function equatorialPosition(jd: number, body: SweBody) {
	const model = engine();
	return model.sky(model.julianTT(jd), SWE_ID[body]);
}
export function nextEclipse(jd: number, body: 'sun' | 'moon') {
	return engine().nextEclipse(jd, body);
}
export function houseData(jd: number, lat: number, lon: number, system: HouseSystem, zodiac: Zodiac, chartEpoch = jd) {
	if (!Number.isFinite(chartEpoch)) throw RangeError('Invalid chart epoch');
	return engine().houseData(jd, lat, lon, system, zodiac);
}
