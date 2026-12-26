import { buildChart } from '$lib/astro/chart';
import type { Chart, ChartSettings } from '$lib/astro/types';
import type { ExportMeta } from '$lib/export/aiText';
import type { ShareState } from '$lib/share/link';
import { isAllowedBirthDate, todayIso } from '$lib/time/dates';
import { resolveBirthTime } from '$lib/time/resolve';
import type { BirthFormValue } from './types';

export type CastResult =
	| { kind: 'ok'; chart: Chart; meta: ExportMeta; share: ShareState }
	/** Not castable yet: the form's own checks say why. */
	| { kind: 'incomplete' }
	/** Messages in `errors` by these names. */
	| { kind: 'timeZone' }
	| { kind: 'calculation' };

/**
 * A filled-in birth form as a chart, with what the exports and the share link need. Synchronous: the ephemeris
 * must already be loaded. Used for both people: the first with its own form's settings, the second with the first
 * chart's (`settings`).
 */
export function castForm(form: BirthFormValue, settings: ChartSettings): CastResult {
	const p = form.place;
	if (!p || !/^\d{4}-\d{2}-\d{2}$/.test(form.date) || !isAllowedBirthDate(form.date, todayIso()))
		return { kind: 'incomplete' };
	let r: ReturnType<typeof resolveBirthTime>;
	try {
		r = resolveBirthTime({
			date: form.date,
			time: form.time,
			tz: p.tz,
			lon: p.lon,
			offsetOverrideMinutes: form.offsetOverrideMinutes,
			overlap: form.overlap
		});
	} catch {
		return { kind: 'timeZone' };
	}
	if (r.status !== 'ok') return { kind: 'incomplete' };
	const s = { ...settings };
	let chart: Chart;
	try {
		chart = buildChart({ jdUT: r.jdUT, lat: p.lat, lon: p.lon, timeKnown: r.timeKnown, settings: s });
	} catch {
		return { kind: 'calculation' };
	}
	const time = r.timeKnown ? form.time : null;
	return {
		kind: 'ok',
		chart,
		meta: {
			date: form.date,
			time,
			offsetSeconds: r.offsetSeconds,
			tz: p.tz,
			placeLabel: p.label,
			lat: p.lat,
			lon: p.lon
		},
		share: {
			v: 1,
			date: form.date,
			time,
			offsetMinutes: r.offsetMinutes,
			offsetSet: form.offsetOverrideMinutes !== undefined || r.repeated,
			tz: p.tz,
			placeId: p.id,
			placeLabel: p.label,
			...(p.lookupName ? { lookupName: p.lookupName } : {}),
			lat: p.lat,
			lon: p.lon,
			settings: s
		}
	};
}
