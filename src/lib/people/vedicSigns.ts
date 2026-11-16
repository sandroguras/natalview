import type { BirthFormValue } from '$lib/form/types';
import { castVedic } from '$lib/vedic/castVedic';
import type { Person } from './people';

/**
 * A saved person's Sun, Moon and Lagna in the Vedic (sidereal) zodiac, for their row on the Vedic page (the list
 * keeps the Western signs from the time of saving). Without a birth time there is no Lagna; a sign that changes that
 * day shows the noon one, as the stored Western signs do. Null when the birth can't be cast. Ephemeris must be loaded.
 */
export function vedicSigns(form: BirthFormValue): Person['signs'] | null {
	const r = castVedic(form);
	if (r.kind !== 'ok') return null;
	const sign = (id: string) => r.chart.grahas.find((g) => g.id === id)?.signs[0];
	const sun = sign('sun');
	const moon = sign('moon');
	if (sun === undefined || moon === undefined) return null;
	return { sun, moon, asc: r.chart.lagna?.signs[0] ?? null };
}
