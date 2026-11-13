// The chosen day's sky as a sky reading sends it: the ten planets and the slow transits, in whole months, with no
// calendar date (the day is only "N days from today").
import { houseOf } from '$lib/astro/chart';
import { activeTransits, skyAt, type TransitSpan } from '$lib/astro/transits';
import type { Chart } from '$lib/astro/types';
import type { SkyPayload } from '$lib/reading/types';

const MONTH = 30.44;
const months = (days: number) => Math.min(60, Math.max(0, Math.round(days / MONTH)));
/** At most this many transits coming in the year after the day. */
const COMING = 5;

export function skyPayload(chart: Chart, spans: TransitSpan[], jd: number, day: number): SkyPayload {
	const cusps = chart.cusps;
	return {
		daysFromToday: day,
		transits: skyAt(jd, chart.input.settings.zodiac).map((p) => ({ id: p.id, lon: p.lon, retrograde: p.retrograde, house: cusps ? houseOf(p.lon, cusps) : null })),
		contacts: activeTransits(chart, spans, jd).map((a) => {
			const next = a.exact.find((x) => x >= jd);
			return {
				transit: a.transit, natal: a.natal, type: a.type, orb: Math.round(a.orb * 100) / 100, applying: a.applying,
				monthsSinceStart: months(jd - a.start), monthsToExact: next === undefined ? null : months(next - jd), monthsToEnd: months(a.end - jd)
			};
		}),
		coming: spans
			.filter((s) => s.start > jd && s.start <= jd + 365)
			.sort((a, b) => a.start - b.start)
			.slice(0, COMING)
			.map((s) => ({ transit: s.transit, natal: s.natal, type: s.type, monthsToStart: months(s.start - jd) }))
	};
}
