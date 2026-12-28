/** The optional asteroids, in the order they are listed. */
export const ASTEROIDS = ['ceres', 'pallas', 'juno', 'vesta'] as const;
export type AsteroidId = (typeof ASTEROIDS)[number];

export type BodyId =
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
	| 'node'
	| 'lilith'
	| 'chiron'
	| AsteroidId
	| 'fortune'
	| 'vertex'
	| 'asc'
	| 'mc';

/** The bodies of a standard chart. The optional asteroids are not among them: see ALL_BODIES. */
export const ROW_ORDER: BodyId[] = [
	'sun',
	'moon',
	'mercury',
	'venus',
	'mars',
	'jupiter',
	'saturn',
	'uranus',
	'neptune',
	'pluto',
	'node',
	'lilith',
	'chiron',
	'fortune',
	'vertex',
	'asc',
	'mc'
];

/** Every body a chart can hold, in chart order: ROW_ORDER with the asteroids after Chiron. */
export const ALL_BODIES: BodyId[] = ROW_ORDER.flatMap((id) => (id === 'chiron' ? [id, ...ASTEROIDS] : [id]));

export type HouseSystem = 'placidus' | 'whole-sign' | 'koch' | 'equal' | 'porphyry' | 'regiomontanus' | 'campanus';
export type Zodiac = 'tropical' | 'sidereal-lahiri';
export type NodeType = 'true' | 'mean';

export type AspectType = 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition';

/** Changes to the standard aspects and bodies. They apply to the natal chart and to contacts between two charts. */
export interface AdvancedSettings {
	/** Aspects left out altogether, even exact ones. */
	disabled: AspectType[];
	/** One orb in degrees for every pair of bodies; an aspect not named here keeps the standard orbs. */
	orbs: Partial<Record<AspectType, number>>;
	/** Asteroids added to the chart. */
	asteroids: AsteroidId[];
}

export interface ChartSettings {
	zodiac: Zodiac;
	houseSystem: HouseSystem;
	node: NodeType;
	/** Absent when everything is standard. */
	advanced?: AdvancedSettings;
}

/** Mean node by default, as on Astro-Seek, so the figures people compare match (owner's choice, 2026-11-06). */
export const DEFAULT_SETTINGS: ChartSettings = { zodiac: 'tropical', houseSystem: 'placidus', node: 'mean' };

export interface ChartInput {
	jdUT: number;
	lat: number;
	lon: number;
	timeKnown: boolean;
	settings: ChartSettings;
}

export interface Point {
	id: BodyId;
	lon: number;
	speed: number;
	retrograde: boolean;
	/** 0 = Aries … 11 = Pisces */
	sign: number;
	house: number | null;
}

export interface Aspect {
	/** Earlier in ALL_BODIES than `b`. */
	a: BodyId;
	b: BodyId;
	type: AspectType;
	orb: number;
	applying: boolean;
}

export type Element = 'fire' | 'earth' | 'air' | 'water';
export type Mode = 'cardinal' | 'fixed' | 'mutable';

export interface Chart {
	input: ChartInput;
	points: Point[];
	cusps: number[] | null;
	houseSystemUsed: HouseSystem | null;
	aspects: Aspect[];
	elements: Record<Element, BodyId[]>;
	modes: Record<Mode, BodyId[]>;
	moonUncertain: boolean;
}
