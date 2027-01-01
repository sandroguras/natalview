// Sizuste 0.1 ships JavaScript. Declare only the entry points NatalView consumes.
declare module 'sizuste-ephemeris/browser' {
	import type { SweBody } from '$lib/astro/ephemeris';
	import type { Zodiac, HouseSystem } from '$lib/astro/types';
	export function initEphemeris(metadata: unknown, bytes: Uint8Array): void;
	export function bodyPosition(jd: number, body: SweBody, zodiac: Zodiac): { lon: number; speed: number };
	export function houseData(
		jd: number,
		lat: number,
		lon: number,
		system: HouseSystem,
		zodiac: Zodiac
	): {
		cusps: number[];
		asc: number;
		mc: number;
		vertex: number;
		systemUsed: HouseSystem;
	};
}
declare module 'sizuste-ephemeris' {
	export { bodyPosition, houseData } from 'sizuste-ephemeris/browser';
	export function julianTT(jd: number): number;
}
declare module 'sizuste-ephemeris/motion' {
	export function toTT(metadata: unknown, jd: number): number;
}
