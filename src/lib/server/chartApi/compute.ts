import { buildChart } from '$lib/astro/chart';
import { DEFAULT_SETTINGS, type Chart } from '$lib/astro/types';
import { isLocale } from '$lib/i18n/locales';
import { encodeShort, placeSlug } from '$lib/share/short';
import { validZone } from '$lib/share/link';
import { isAllowedBirthDate, todayIso } from '$lib/time/dates';
import { resolveBirthTime } from '$lib/time/resolve';
import { wheelLines } from '$lib/wheel/aspectLines';
import type { ChartReply, ChartRequest } from './types';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isObject = (x: unknown): x is Record<string, unknown> =>
	typeof x === 'object' && x !== null && !Array.isArray(x);
const inRange = (x: unknown, lo: number, hi: number): x is number =>
	typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;

/** Shape check only; null when the body is not a ChartRequest. */
export function parseChartRequest(body: unknown): ChartRequest | null {
	if (!isObject(body)) return null;
	const { date, time, place, overlap, lang } = body;
	if (typeof date !== 'string' || !DATE.test(date)) return null;
	if (time !== null && (typeof time !== 'string' || !TIME.test(time))) return null;
	if (overlap !== undefined && overlap !== 'earlier' && overlap !== 'later') return null;
	if (typeof lang !== 'string' || !isLocale(lang)) return null;
	if (!isObject(place)) return null;
	const { id, name, lat, lon, tz, lookupName } = place;
	if (lookupName !== undefined && (typeof lookupName !== 'string' || !lookupName.trim() || lookupName.length > 200))
		return null;
	if (id !== null && !(Number.isInteger(id) && (id as number) > 0)) return null;
	if (typeof name !== 'string' || name.length > 200) return null;
	if (!inRange(lat, -90, 90) || !inRange(lon, -180, 180) || !validZone(tz)) return null;
	return { date, time, place: { id: id as number | null, name, lookupName, lat, lon, tz }, overlap, lang };
}

/**
 * The cast behind computeChart, also used by the picture endpoint. Ephemeris must be loaded.
 * Throws when the engine fails; callers answer 500.
 */
export function castRequest(
	req: ChartRequest
): { ok: true; chart: Chart; offsetMinutes: number } | { ok: false; reply: Exclude<ChartReply, { status: 'ok' }> } {
	const { date, time, place, overlap } = req;
	if (!isAllowedBirthDate(date, todayIso())) return { ok: false, reply: { status: 'invalid', field: 'date' } };
	let r: ReturnType<typeof resolveBirthTime>;
	try {
		r = resolveBirthTime({ date, time, tz: place.tz, lon: place.lon, overlap });
	} catch {
		return { ok: false, reply: { status: 'invalid', field: 'place' } };
	}
	if (r.status === 'out-of-range') return { ok: false, reply: { status: 'invalid', field: 'date' } };
	if (r.status !== 'ok') return { ok: false, reply: r };
	const chart = buildChart({
		jdUT: r.jdUT,
		lat: place.lat,
		lon: place.lon,
		timeKnown: r.timeKnown,
		settings: { ...DEFAULT_SETTINGS }
	});
	return { ok: true, chart, offsetMinutes: r.offsetMinutes };
}

/** The chart for a request, in the shape the bot reads. Ephemeris must be loaded. Throws when the engine fails; callers answer 500. */
export function computeChart(req: ChartRequest, origin: string): ChartReply {
	const cast = castRequest(req);
	if (!cast.ok) return cast.reply;
	const { chart, offsetMinutes } = cast;
	const { place, lang } = req;
	const fragment = encodeShort({
		date: req.date,
		time: req.time,
		settings: DEFAULT_SETTINGS,
		// A repeated-hour time is only the same chart on the site when the link carries the chosen offset.
		offsetMinutes: req.overlap ? offsetMinutes : undefined,
		place:
			place.id !== null
				? { kind: 'id', id: place.id, slug: placeSlug(place.lookupName ?? place.name) }
				: { kind: 'coords', lat: place.lat, lon: place.lon, tz: place.tz }
	});
	return {
		status: 'ok',
		chart: {
			timeKnown: chart.input.timeKnown,
			moonUncertain: chart.moonUncertain,
			offsetMinutes,
			points: chart.points.map(({ id, lon, sign, house, retrograde }) => ({ id, lon, sign, house, retrograde })),
			cusps: chart.cusps,
			lines: wheelLines(chart)
		},
		siteUrl: `${origin}/${lang === 'en' ? '' : lang + '/'}#${fragment}`
	};
}
