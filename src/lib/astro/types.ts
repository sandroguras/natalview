export type BodyId =
	| 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto'
	| 'node' | 'lilith' | 'chiron' | 'fortune' | 'vertex' | 'asc' | 'mc';

export const ROW_ORDER: BodyId[] = [
	'sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto',
	'node', 'lilith', 'chiron', 'fortune', 'vertex', 'asc', 'mc'
];

export type HouseSystem = 'placidus' | 'whole-sign' | 'koch' | 'equal' | 'porphyry' | 'regiomontanus' | 'campanus';
export type Zodiac = 'tropical' | 'sidereal-lahiri';
export type NodeType = 'true' | 'mean';

export interface ChartSettings {
	zodiac: Zodiac;
	houseSystem: HouseSystem;
	node: NodeType;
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

export type AspectType = 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition';

export interface Aspect {
	/** Earlier in ROW_ORDER than `b`. */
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
