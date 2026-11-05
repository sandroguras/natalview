import type { ChartSettings } from '$lib/astro/types';

export interface Place {
	id: number | null;
	label: string;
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
	offsetOverrideMinutes?: number;
	overlap?: 'earlier' | 'later';
}
