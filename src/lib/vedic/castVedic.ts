import type { ChartSettings, NodeType } from '$lib/astro/types';
import type { ExportMeta } from '$lib/export/aiText';
import { castForm } from '$lib/form/castForm';
import type { BirthFormValue } from '$lib/form/types';
import type { ShareState } from '$lib/share/link';
import { resolveBirthTime } from '$lib/time/resolve';
import { buildVedicChart } from './chart';
import type { VedicChart } from './types';

/** The Vedic chart is always sidereal with whole-sign houses; only the node is the person's choice. */
export const VEDIC_SETTINGS = (node: NodeType): ChartSettings => ({ zodiac: 'sidereal-lahiri', houseSystem: 'whole-sign', node });

export type VedicCast =
	| { kind: 'ok'; chart: VedicChart; meta: ExportMeta; share: ShareState }
	| { kind: 'incomplete' }
	| { kind: 'timeZone' }
	| { kind: 'calculation' };

/** The next calendar date, as YYYY-MM-DD. */
function nextDate(date: string): string {
	const [y, m, d] = date.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

/**
 * The local day of the birth date as two Julian days (midnight to midnight). If a midnight is skipped or doubled
 * by a clock change, or the zone cannot be read, it falls back to noon plus and minus half a day.
 */
export function localDay(form: BirthFormValue, noonJd: number): { startJd: number; endJd: number } {
	const fallback = { startJd: noonJd - 0.5, endJd: noonJd + 0.5 };
	const p = form.place;
	if (!p) return fallback;
	try {
		const at = (date: string) => resolveBirthTime({
			date, time: '00:00', tz: p.tz, lon: p.lon, offsetOverrideMinutes: form.offsetOverrideMinutes
		});
		const a = at(form.date);
		const b = at(nextDate(form.date));
		if (a.status !== 'ok' || b.status !== 'ok') return fallback;
		return { startJd: a.jdUT, endJd: b.jdUT };
	} catch {
		return fallback;
	}
}

/** A birth form as a Vedic chart, with what the exports and the share link need. Ephemeris must be loaded. */
export function castVedic(form: BirthFormValue): VedicCast {
	const r = castForm(form, VEDIC_SETTINGS(form.settings.node));
	if (r.kind !== 'ok') return r;
	const { jdUT, lat, lon, timeKnown } = r.chart.input;
	try {
		const chart = buildVedicChart({
			jdUT, lat, lon, node: form.settings.node, day: timeKnown ? null : localDay(form, jdUT)
		});
		return { kind: 'ok', chart, meta: r.meta, share: r.share };
	} catch {
		return { kind: 'calculation' };
	}
}
