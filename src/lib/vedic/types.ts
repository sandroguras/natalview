import type { NodeType } from '$lib/astro/types';
import type { Maha } from './dasha';
import type { Drishti } from './drishti';

export type GrahaId = 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn' | 'rahu' | 'ketu';

/** The nine grahas in the order the table lists them. */
export const GRAHA_ORDER: GrahaId[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];

export type PointId = GrahaId | 'lagna';

export interface VedicPoint {
	id: PointId;
	/** Sidereal (Lahiri) longitude; the local-noon one when the time is unknown. */
	lon: number;
	retrograde: boolean;
	/** Every sign it is in during the day: one entry when certain, the noon sign first otherwise. */
	signs: number[];
	/** Every nakshatra it touches during the day (0 to 26), in order of time: one entry when certain. */
	nakshatras: number[];
	/** null when it is not the same all day. */
	pada: 1 | 2 | 3 | 4 | null;
	/** 1 to 12 from `firstSign`; null when the chart has no houses. */
	house: number | null;
	/** D9 sign; null without a birth time. */
	navamsa: number | null;
}

export interface VedicChart {
	timeKnown: boolean;
	node: NodeType;
	lagna: VedicPoint | null;
	grahas: VedicPoint[]; // GRAHA_ORDER
	/** What house 1 is counted from; null = signs only. */
	houseBase: 'lagna' | 'moon' | null;
	firstSign: number | null;
	/** D9 lagna sign; null without a birth time. */
	navamsaLagna: number | null;
	/** null without a birth time. */
	dasha: Maha[] | null;
	birthJd: number;
	drishti: Drishti[];
}
