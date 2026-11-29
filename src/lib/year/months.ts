// The twelve months of "Your 2027" worked out on the page: each month's slow transits with their exact dates, its
// New and Full Moon, and what a chapter request sends for it (no dates: the page prints them, from this).
import { houseOf } from '$lib/astro/chart';
import { julianDayUT } from '$lib/astro/julian';
import { orbAt, skyAt, transitSpans, TRANSIT_ORBS, type TransitSpan } from '$lib/astro/transits';
import type { Chart } from '$lib/astro/types';
import { YEAR, type SkyPayload, type YearPayload } from '$lib/reading/types';

export interface MonthTransit {
	span: TransitSpan;
	/** The tightest orb in the month, and whether it is closing in the middle of its time in the month. */
	orb: number;
	applying: boolean;
	begins: boolean;
	ends: boolean;
	/** The exact passes inside the month (Julian days). */
	exact: number[];
}

export interface Lunation {
	jd: number;
	lon: number;
	house: number | null;
}

export interface YearMonth {
	month: number;
	start: number;
	end: number;
	transits: MonthTransit[];
	newMoon: Lunation | null;
	fullMoon: Lunation | null;
	payload: YearPayload;
}

const norm = (x: number) => ((x % 360) + 360) % 360;

/** Moon minus Sun, 0 to 360: 0 at the New Moon, 180 at the Full Moon. */
function elongation(jd: number, chart: Chart): number {
	const sky = skyAt(jd, chart.input.settings.zodiac);
	return norm(sky[1].lon - sky[0].lon);
}

/** The moment in [a, b] where the elongation reaches `target` (0 or 180), to about a minute. */
function refine(a: number, b: number, target: number, chart: Chart): number {
	const off = (jd: number) => {
		const d = norm(elongation(jd, chart) - target);
		return d > 180 ? d - 360 : d;
	};
	for (let i = 0; i < 16; i++) {
		const mid = (a + b) / 2;
		if (off(a) * off(mid) <= 0) b = mid;
		else a = mid;
	}
	return (a + b) / 2;
}

function lunations(chart: Chart, start: number, end: number): { newMoon: Lunation | null; fullMoon: Lunation | null } {
	let newMoon: Lunation | null = null;
	let fullMoon: Lunation | null = null;
	const at = (jd: number): Lunation => {
		const moon = skyAt(jd, chart.input.settings.zodiac)[1].lon;
		return { jd, lon: moon, house: chart.cusps && chart.input.timeKnown ? houseOf(moon, chart.cusps) : null };
	};
	let prev = elongation(start, chart);
	for (let jd = start + 0.5; jd <= end; jd += 0.5) {
		const e = elongation(jd, chart);
		if (!newMoon && prev > 300 && e < 60) newMoon = at(refine(jd - 0.5, jd, 0, chart));
		if (!fullMoon && prev < 180 && e >= 180) fullMoon = at(refine(jd - 0.5, jd, 180, chart));
		prev = e;
	}
	return { newMoon: newMoon && newMoon.jd < end ? newMoon : null, fullMoon: fullMoon && fullMoon.jd < end ? fullMoon : null };
}

function monthTransits(chart: Chart, spans: TransitSpan[], start: number, end: number): MonthTransit[] {
	return spans
		.filter((s) => s.start < end && s.end >= start)
		.map((span) => {
			const from = Math.max(start, span.start);
			const to = Math.min(end, span.end);
			const samples = [from, to, ...span.exact.filter((x) => x >= from && x <= to)];
			for (let jd = from; jd < to; jd += 2) samples.push(jd);
			const orb = Math.min(...samples.map((jd) => orbAt(chart, span, jd)));
			const mid = (from + to) / 2;
			return {
				span,
				orb,
				applying: orbAt(chart, span, mid + 1 / 24) < orbAt(chart, span, mid),
				begins: span.start >= start && span.start < end,
				ends: span.end >= start && span.end < end,
				exact: span.exact.filter((x) => x >= start && x < end)
			};
		})
		.filter((t) => t.orb <= TRANSIT_ORBS[t.span.transit])
		.sort((a, b) => {
			const news = (t: MonthTransit) => (t.begins || t.ends || t.exact.length ? 0 : 1);
			return news(a) - news(b) || a.orb / TRANSIT_ORBS[a.span.transit] - b.orb / TRANSIT_ORBS[b.span.transit];
		});
}

/** All twelve months of the year for this chart. Takes a moment (the ephemeris runs a few thousand times). */
export function yearMonths(chart: Chart, year = YEAR): YearMonth[] {
	const first = julianDayUT(year, 1, 1, 0);
	const last = julianDayUT(year + 1, 1, 1, 0);
	// Wide enough that a transit running into the year has its real start and end.
	const spans = transitSpans(chart, first - 500, last + 500);
	const timed = chart.input.timeKnown && !!chart.cusps;
	return Array.from({ length: 12 }, (_, i) => {
		const month = i + 1;
		const start = julianDayUT(year, month, 1, 0);
		const end = month === 12 ? last : julianDayUT(year, month + 1, 1, 0);
		const transits = monthTransits(chart, spans, start, end);
		const { newMoon, fullMoon } = lunations(chart, start, end);
		const mid = (start + end) / 2;
		const payload: YearPayload = {
			month,
			transits: skyAt(mid, chart.input.settings.zodiac).map((p) => ({
				id: p.id, lon: p.lon, retrograde: p.retrograde, house: timed ? houseOf(p.lon, chart.cusps!) : null
			})),
			contacts: transits.map((t) => ({
				transit: t.span.transit, natal: t.span.natal, type: t.span.type, orb: Math.round(t.orb * 100) / 100,
				applying: t.applying, begins: t.begins, exact: t.exact.length > 0, ends: t.ends
			})),
			newMoon: newMoon && { lon: newMoon.lon, house: newMoon.house },
			fullMoon: fullMoon && { lon: fullMoon.lon, house: fullMoon.house }
		};
		return { month, start, end, transits, newMoon, fullMoon, payload };
	});
}

/** A month as the basis chips read it (the same shape a sky reading's day has). */
export function monthAsSky(y: YearPayload): SkyPayload {
	return {
		daysFromToday: 0,
		transits: y.transits,
		contacts: y.contacts.map((c) => ({
			transit: c.transit, natal: c.natal, type: c.type, orb: c.orb, applying: c.applying, monthsSinceStart: 0, monthsToExact: null, monthsToEnd: 0
		})),
		coming: []
	};
}
