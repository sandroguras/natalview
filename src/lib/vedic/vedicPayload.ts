// What a Vedic reading request carries: the sidereal positions and the current period's lords, never a date, a
// Julian day or anything else that would give the birth moment away.
import type { Locale } from '$lib/i18n/locales';
import type { ReadingRequest, ReadingTopic, VedicPayload } from '$lib/reading/types';
import { currentPeriod, roundedLeft } from './dasha';
import type { GrahaId, VedicChart } from './types';

/** The chart as sent for a reading. `nowJd` is the visitor's clock; it only picks the period and is not sent. */
export function vedicPayload(chart: VedicChart, nowJd: number): VedicPayload {
	const now = chart.dasha && nowJd >= chart.birthJd ? currentPeriod(chart.dasha, nowJd) : null;
	return {
		timeKnown: chart.timeKnown,
		houseBase: chart.houseBase,
		node: chart.node,
		lagna: chart.lagna?.lon ?? null,
		grahas: chart.grahas.map((g) => ({
			id: g.id as GrahaId, lon: g.lon, retrograde: g.retrograde, signs: [...g.signs], nakshatras: [...g.nakshatras]
		})),
		dasha: now && {
			maha: now.maha.lord,
			antar: now.antar.lord,
			mahaYearsLeft: roundedLeft(now.maha.endJd, nowJd).years,
			antarMonthsLeft: roundedLeft(now.antar.endJd, nowJd).months
		}
	};
}

export const vedicRequest = (chart: VedicChart, topic: ReadingTopic, locale: Locale, nowJd: number): ReadingRequest => ({
	mode: 'vedic', topic, locale, chart: vedicPayload(chart, nowJd)
});
