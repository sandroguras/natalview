import { firdariaAt, firdariaCycle, FIRDARIA_CYCLE, isDayChart, type FirdariaRuler, type NodeOrder } from './firdaria';
import { cursorAt, monthStart } from './profectionCursor';
import { ageAt, birthday, MAX_PROFECTION_AGE, profectionYear } from './profections';
import { releasingAt, type Lot } from './releasing';
import type { BodyId, Chart } from './types';

export type TimingScale = 'decade' | 'year' | 'month' | 'week' | 'day';
export const TIMING_SCALES: readonly TimingScale[] = ['decade', 'year', 'month', 'week', 'day'];

const LEVEL_IDS = ['level1', 'level2', 'level3', 'level4'] as const;
export type TimingRowId = 'year' | 'month' | 'major' | 'minor' | (typeof LEVEL_IDS)[number];

export interface TimingSource {
	chart: Chart;
	lot: Lot;
	/** Releasing year, 360 or 365.25 days. Any other length leaves the releasing rows out. */
	yearDays: number;
	nodeOrder: NodeOrder;
}

/** The stretch of time on screen, as UTC Julian days. */
export interface TimingView {
	scale: TimingScale;
	/** Inclusive. */
	from: number;
	/** Exclusive. */
	to: number;
}

export interface TimingPeriod {
	/** The engine's own Julian day, never clipped. Inclusive. */
	start: number;
	/** The engine's own Julian day, never clipped. Exclusive. */
	end: number;
	/** 0 Aries to 11 Pisces, or null for a Firdaria period, which has only a ruler. */
	sign: number | null;
	ruler: BodyId | FirdariaRuler;
	/** Loosing of the bond, in the releasing rows only. */
	bond: boolean;
}

export interface TimingBand extends TimingPeriod {
	/** Position and size of the visible part, as fractions of the view. */
	left: number;
	width: number;
	/** Whether the real start and the real end are inside the view. */
	opens: boolean;
	closes: boolean;
}

export interface TimingRow {
	id: TimingRowId;
	/** Too many periods to tell apart at this scale. No bands are calculated. */
	dense: boolean;
	bands: TimingBand[];
}

export interface TimingTick {
	jd: number;
	/** Fraction of the view. */
	left: number;
}

type TickUnit = 'year' | 'month' | 'day' | 'hour';

const MINUTE = 1 / 1440;
/** Julian day rounding allowance, the same 1e-4 minutes that profectionCursor.ts uses, so both change together. */
const NOISE_DAYS = 1e-4 / 1440;
const UNIX_EPOCH_JD = 2440587.5;
const DAY_MS = 86_400_000;
const YEAR = 365.25;

const SPANS: Readonly<Record<TimingScale, number>> = {
	decade: 10 * YEAR,
	year: YEAR,
	month: YEAR / 12,
	week: 7,
	day: 1
};

/** Arrow keys and Page keys, in days. */
export const TIMING_STEPS: Readonly<Record<TimingScale, { arrow: number; page: number }>> = {
	decade: { arrow: YEAR / 12, page: YEAR },
	year: { arrow: 7, page: YEAR / 12 },
	month: { arrow: 1, page: 7 },
	week: { arrow: 1 / 4, page: 1 },
	day: { arrow: 1 / 24, page: 1 / 4 }
};

const UNIT_DAYS: Readonly<Record<TickUnit, number>> = { year: YEAR, month: YEAR / 12, day: 1, hour: 1 / 24 };
const TICKS: Readonly<Record<TimingScale, { unit: TickUnit; steps: readonly number[] }>> = {
	decade: { unit: 'year', steps: [1, 2, 5] },
	year: { unit: 'month', steps: [1, 2, 3, 6] },
	month: { unit: 'day', steps: [1, 2, 5, 10, 15] },
	week: { unit: 'day', steps: [1, 2, 3, 4] },
	day: { unit: 'hour', steps: [1, 2, 3, 4, 6, 12] }
};

/** Hard ceiling on bands per row, whatever the caller asks for. */
const MAX_BANDS = 240;
/** Mean releasing period: the twelve signs share 211 counts. */
const MEAN_COUNT = 211 / 12;
/** Months per count at levels 1 to 4. */
const LEVEL_MONTHS: readonly number[] = [12, 1, 1 / 12, 1 / 144];

const limitOf = (birth: number): number => birthday(birth, MAX_PROFECTION_AGE + 1);

/** A view that starts at a moment, moved as needed to stay between birth and the 201st birthday. */
export function timingViewFrom(birth: number, from: number, scale: TimingScale): TimingView {
	const limit = limitOf(birth);
	const span = SPANS[scale];
	const start = Math.max(birth, Math.min(from, limit - span));
	return { scale, from: start, to: Math.min(limit, start + span) };
}

/**
 * The default view for a moment. Views advance by half their length, so the moment falls in the middle half, with
 * context on both sides, except next to birth and the 201st birthday.
 */
export function timingViewAt(birth: number, moment: number, scale: TimingScale): TimingView {
	const half = SPANS[scale] / 2;
	const centre = birth + Math.round((moment - birth) / half) * half;
	return timingViewFrom(birth, centre - half, scale);
}

/** Whether a view kept from earlier still fits this birth, scale and moment. */
export function timingViewHolds(view: TimingView, birth: number, scale: TimingScale, moment: number): boolean {
	return (
		view.scale === scale &&
		view.from >= birth &&
		view.to <= limitOf(birth) &&
		moment >= view.from &&
		moment < view.to
	);
}

/** The nearest selectable whole UTC minute inside a view. */
export function clampToView(view: TimingView, jd: number): number {
	const last = monthStart(view.to) - MINUTE;
	return Math.min(last, monthStart(Math.max(view.from, Math.min(jd, last))));
}

/** The whole UTC minute at a fraction of a view. */
export function momentInView(view: TimingView, fraction: number): number {
	return clampToView(view, view.from + fraction * (view.to - view.from));
}

/** The visible part of a period, or null when none of it is in view. */
export function placePeriod(period: TimingPeriod, view: TimingView): TimingBand | null {
	const from = Math.max(period.start, view.from);
	const to = Math.min(period.end, view.to);
	// The allowance also drops a neighbour that only touches the edge.
	if (to - from <= NOISE_DAYS) return null;
	const span = view.to - view.from;
	return {
		...period,
		left: (from - view.from) / span,
		width: (to - from) / span,
		opens: period.start >= view.from,
		closes: period.end <= view.to
	};
}

const signPeriod = (period: {
	start: number;
	end: number;
	sign: number;
	ruler: BodyId;
	bond?: boolean;
}): TimingPeriod => ({
	start: period.start,
	end: period.end,
	sign: period.sign,
	ruler: period.ruler,
	bond: period.bond ?? false
});

const rulerPeriod = (period: { start: number; end: number; ruler: FirdariaRuler }): TimingPeriod => ({
	start: period.start,
	end: period.end,
	sign: null,
	ruler: period.ruler,
	bond: false
});

function risingSign(chart: Chart): number | null {
	if (!chart.input.timeKnown) return null;
	return chart.points.find((point) => point.id === 'asc')?.sign ?? null;
}

const validYear = (yearDays: number): boolean => yearDays === 360 || yearDays === 365.25;

function profectionPeriods(birth: number, rising: number, view: TimingView, months: boolean): TimingPeriod[] {
	const periods: TimingPeriod[] = [];
	for (let age = Math.max(0, ageAt(birth, view.from + NOISE_DAYS)); age <= MAX_PROFECTION_AGE; age++) {
		const year = profectionYear(birth, rising, age);
		if (!year || year.start >= view.to) break;
		periods.push(...(months ? year.months : [year]).map(signPeriod));
	}
	return periods;
}

function firdariaPeriods(
	birth: number,
	day: boolean,
	nodes: NodeOrder,
	view: TimingView,
	minors: boolean
): TimingPeriod[] {
	const periods: TimingPeriod[] = [];
	const first = Math.floor(Math.max(0, ageAt(birth, view.from + NOISE_DAYS)) / FIRDARIA_CYCLE);
	// A view near a 75th birthday reaches into the next cycle.
	for (let cycle = first; cycle * FIRDARIA_CYCLE <= MAX_PROFECTION_AGE; cycle++) {
		const majors = firdariaCycle(birth, day, nodes, cycle);
		if (majors[0].start >= view.to) break;
		periods.push(...(minors ? majors.flatMap((major) => major.minors) : majors).map(rulerPeriod));
	}
	return periods;
}

/** The engine returns the children of one parent at a time, so this steps from parent to parent across the view. */
function releasingPeriods({ chart, lot, yearDays }: TimingSource, view: TimingView, level: number): TimingPeriod[] {
	const periods: TimingPeriod[] = [];
	let at = view.from;
	while (at < view.to - NOISE_DAYS) {
		const siblings = releasingAt(chart, at, lot, yearDays)[level]?.periods ?? [];
		const last = siblings.at(-1);
		if (!last || last.end <= at) break;
		periods.push(...siblings.map(signPeriod));
		at = last.end;
	}
	return periods;
}

/**
 * Every row for a view, from the same engines as the detail panels. A row whose periods would on average be more than
 * maxBands is marked dense and not calculated, which bounds the work at every scale. The test uses the mean length, so
 * a row does not flip between the two states as the view moves. Empty without a birth time.
 */
export function timingRows(source: TimingSource, view: TimingView, maxBands: number): TimingRow[] {
	const { chart, yearDays, nodeOrder } = source;
	const birth = chart.input.jdUT;
	const span = view.to - view.from;
	const most = Math.max(1, Math.min(MAX_BANDS, Number.isFinite(maxBands) ? maxBands : MAX_BANDS));

	const row = (id: TimingRowId, meanDays: number, collect: () => TimingPeriod[]): TimingRow => {
		if (span / meanDays > most) return { id, dense: true, bands: [] };
		const bands = collect().flatMap((period) => placePeriod(period, view) ?? []);
		return { id, dense: false, bands };
	};

	const rows: TimingRow[] = [];
	const rising = risingSign(chart);
	if (rising !== null) {
		rows.push(row('year', YEAR, () => profectionPeriods(birth, rising, view, false)));
		rows.push(row('month', YEAR / 12, () => profectionPeriods(birth, rising, view, true)));
	}
	const day = isDayChart(chart);
	if (day !== null) {
		const major = (FIRDARIA_CYCLE * YEAR) / 9;
		rows.push(row('major', major, () => firdariaPeriods(birth, day, nodeOrder, view, false)));
		rows.push(row('minor', major / 7, () => firdariaPeriods(birth, day, nodeOrder, view, true)));
	}
	if (validYear(yearDays) && releasingAt(chart, view.from, source.lot, yearDays).length) {
		LEVEL_IDS.forEach((id, level) => {
			const mean = (MEAN_COUNT * LEVEL_MONTHS[level] * yearDays) / 12;
			rows.push(row(id, mean, () => releasingPeriods(source, view, level)));
		});
	}
	return rows;
}

/** The period in force in each row at a moment, whether or not the row is dense. */
export function timingAt(source: TimingSource, moment: number): Partial<Record<TimingRowId, TimingPeriod>> {
	const { chart, lot, yearDays, nodeOrder } = source;
	const birth = chart.input.jdUT;
	const { age, part, jd } = cursorAt(birth, moment);
	const found: Partial<Record<TimingRowId, TimingPeriod>> = {};

	const year = profectionYear(birth, risingSign(chart), age);
	if (year) {
		found.year = signPeriod(year);
		found.month = signPeriod(year.months[part]);
	}
	const day = isDayChart(chart);
	const firdaria = day === null ? null : firdariaAt(birth, day, nodeOrder, jd);
	if (firdaria) {
		found.major = rulerPeriod(firdaria.major);
		if (firdaria.minor) found.minor = rulerPeriod(firdaria.minor);
	}
	if (validYear(yearDays)) {
		releasingAt(chart, jd, lot, yearDays).forEach(({ periods, active }, level) => {
			found[LEVEL_IDS[level]] = signPeriod(periods[active]);
		});
	}
	return found;
}

/** UTC calendar ticks: 1 January, the first of a month, midnights or whole hours, about maxTicks at most. */
export function timingTicks(view: TimingView, maxTicks: number): TimingTick[] {
	const { unit, steps } = TICKS[view.scale];
	const span = view.to - view.from;
	const fits = (size: number): boolean => span / (size * UNIT_DAYS[unit]) <= maxTicks + 1e-6;
	const step = steps.find(fits) ?? steps[steps.length - 1];
	const ms = (jd: number): number => Math.round((jd - UNIX_EPOCH_JD) * DAY_MS);
	const end = ms(view.to);
	const times: number[] = [];

	if (unit === 'day' || unit === 'hour') {
		const size = step * (unit === 'day' ? DAY_MS : DAY_MS / 24);
		for (let time = Math.ceil(ms(view.from) / size) * size; time < end; time += size) times.push(time);
	} else {
		// Setters rather than Date.UTC, which reads years 0 to 99 as 1900 to 1999.
		const date = new Date(ms(view.from));
		date.setUTCHours(0, 0, 0, 0);
		if (unit === 'year') {
			date.setUTCMonth(0, 1);
			date.setUTCFullYear(Math.floor(date.getUTCFullYear() / step) * step);
		} else {
			date.setUTCMonth(Math.floor(date.getUTCMonth() / step) * step, 1);
		}
		while (date.getTime() < end) {
			if (date.getTime() >= ms(view.from)) times.push(date.getTime());
			if (unit === 'year') date.setUTCFullYear(date.getUTCFullYear() + step);
			else date.setUTCMonth(date.getUTCMonth() + step);
		}
	}
	return times.map((time) => {
		const jd = UNIX_EPOCH_JD + time / DAY_MS;
		return { jd, left: Math.max(0, (jd - view.from) / span) };
	});
}
