import type { SweBody, OrbitBody, EclipseKind } from '../../src/lib/astro/ephemeris';
import type { HouseSystem, Zodiac } from '../../src/lib/astro/types';
export interface Model {
	bodyPosition(jd: number, body: SweBody, zodiac: Zodiac): { lon: number; speed: number };
	houseData(
		jd: number,
		lat: number,
		lon: number,
		system: HouseSystem,
		zodiac: Zodiac
	): { cusps: number[]; asc: number; mc: number; vertex: number; systemUsed: HouseSystem };
	julianTT(jd: number): number;
	sky(tt: number, id: number): { ra: number; dec: number };
	nextEclipse(jd: number, body: 'sun' | 'moon'): { jd: number; kind: EclipseKind };
}
export function createModel(core: Uint8Array, extra?: Uint8Array): Model;
export function deltaTSeconds(jd: number): number;
export function heliocentricState(
	jd: number,
	body: OrbitBody
): { position: [number, number, number]; velocity: [number, number, number] };
export function lunarIllumination(jd: number): number;
export function siderealTimeDeg(jd: number): number;
