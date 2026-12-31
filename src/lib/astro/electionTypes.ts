export const PLANETS = [
	'sun',
	'moon',
	'mercury',
	'venus',
	'mars',
	'jupiter',
	'saturn',
	'uranus',
	'neptune',
	'pluto'
] as const;
export type Planet = (typeof PLANETS)[number];
export type Condition =
	| { kind: 'sign'; body: Planet; sign: number }
	| { kind: 'aspect'; body: Planet; other: Planet; angle: number; orb: number }
	| { kind: 'motion'; body: Planet; retro: boolean }
	| { kind: 'phase'; waxing: boolean }
	| { kind: 'horizon'; body: Planet; above: boolean }
	| { kind: 'house'; body: Planet; house: number };

/** UTC Julian days, including start and excluding end. */
export interface WindowJD {
	start: number;
	end: number;
}
export interface SearchControl {
	signal: AbortSignal;
	progress: (fraction: number) => void;
}
