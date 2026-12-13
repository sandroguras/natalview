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
	/** Typed by hand, or that hour's offset when "First" or "Second" was picked for a time that came twice. */
	offsetOverrideMinutes?: number;
	/** That answer in people saved before it was kept as an offset; the form no longer sets it. */
	overlap?: 'earlier' | 'later';
}
