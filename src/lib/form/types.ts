import type { ChartSettings } from '$lib/astro/types';

export interface Place {
	id: number | null;
	label: string;
	/** GeoNames spelling for the share link's shard, independent of display language. */
	lookupName?: string;
	lat: number;
	lon: number;
	tz: string;
}

export interface BirthFormValue {
	date: string;
	/** null when the birth time is unknown */
	time: string | null;
	place: Place | null;
	settings: ChartSettings;
	/** Typed by hand, or the picked hour's (see `overlap`). */
	offsetOverrideMinutes?: number;
	/**
	 * "First" or "Second", picked for a time that came twice. Its offset is kept with it, except in people saved before
	 * that was so (src/lib/form/repeatedHour.ts).
	 */
	overlap?: 'earlier' | 'later';
}
