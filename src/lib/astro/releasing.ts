import { norm360 } from './format';
import { birthday, MAX_PROFECTION_AGE, TRADITIONAL_RULERS } from './profections';
import type { BodyId, Chart } from './types';

export type Lot = 'spirit' | 'fortune';

export interface ReleasePeriod {
	/** Julian day, inclusive. */
	start: number;
	/** Julian day, exclusive. */
	end: number;
	/** 0 Aries to 11 Pisces. */
	sign: number;
	ruler: BodyId;
	/** Loosing of the bond: the first period after the jump to the opposite sign. */
	bond: boolean;
}

export interface ReleaseLevel {
	periods: ReleasePeriod[];
	/** Index of the period in force. */
	active: number;
}

/** Period in ticks from birth. Whole numbers keep clipping exact, so rounding cannot create sliver periods. */
interface TickPeriod {
	from: number;
	to: number;
	sign: number;
	bond: boolean;
}

/** Period length of each sign, Aries to Pisces: years at level 1, smaller units below. */
const COUNTS: readonly number[] = [15, 8, 20, 25, 19, 20, 8, 15, 12, 27, 30, 12];

const TICKS_PER_MONTH = 144;
const YEAR_TICKS = 12 * TICKS_PER_MONTH;
/** Ticks per count at levels 2 to 4: a month, 1/12 and 1/144 of a month. */
const CHILD_UNITS: readonly number[] = [TICKS_PER_MONTH, TICKS_PER_MONTH / 12, 1];

/** Julian day rounding allowance, the same 1e-4 minutes that profectionCursor.ts uses, so both change together. */
const NOISE_DAYS = 1e-4 / 1440;

/** Sign of the lot, or null without a birth time. */
function lotSign(chart: Chart, lot: Lot): number | null {
	if (!chart.input.timeKnown) return null;
	const fortune = chart.points.find((point) => point.id === 'fortune');
	const asc = chart.points.find((point) => point.id === 'asc');
	if (!fortune || !asc) return null;
	if (lot === 'fortune') return fortune.sign;
	// Spirit mirrors Fortune across the Ascendant. Fortune already follows the sect, so this does too.
	return Math.floor(norm360(2 * asc.lon - fortune.lon) / 30) % 12;
}

/** Level 1 periods that start before the limit. A full round takes 211 years, longer than the supported lifetime. */
function topPeriods(lot: number, visible: (tick: number) => boolean): TickPeriod[] {
	const periods: TickPeriod[] = [];
	let from = 0;
	for (let i = 0; visible(from); i++) {
		const sign = (lot + i) % 12;
		const to = from + COUNTS[sign] * YEAR_TICKS;
		periods.push({ from, to, sign, bond: false });
		from = to;
	}
	return periods;
}

/**
 * Subperiods of one parent, the last clipped to its end. After a full round of twelve the order jumps to the sign
 * opposite the parent. The longest parent spans 360 counts and a round takes 211, so there is at most one jump.
 */
function childPeriods(parent: TickPeriod, unit: number, visible: (tick: number) => boolean): TickPeriod[] {
	const periods: TickPeriod[] = [];
	let from = parent.from;
	for (let i = 0; from < parent.to && visible(from); i++) {
		const sign = (parent.sign + i + (i >= 12 ? 6 : 0)) % 12;
		const to = Math.min(from + COUNTS[sign] * unit, parent.to);
		periods.push({ from, to, sign, bond: i === 12 });
		from = to;
	}
	return periods;
}

/**
 * Zodiacal releasing at a moment: every level 1 period of the supported lifetime, then the subperiods of the active
 * parent at levels 2 to 4. Empty without a birth time, before birth, and from the 201st birthday on. Periods that
 * start before that birthday keep their real end, even past it.
 */
export function releasingAt(chart: Chart, moment: number, lot: Lot, yearDays = 360): ReleaseLevel[] {
	if (!Number.isFinite(moment)) throw new RangeError('moment must be a finite Julian day');
	if (yearDays !== 360 && yearDays !== 365.25) throw new RangeError('yearDays must be 360 or 365.25');

	const first = lotSign(chart, lot);
	if (first === null) return [];

	const birth = chart.input.jdUT;
	const limit = birthday(birth, MAX_PROFECTION_AGE + 1);
	const probe = moment + NOISE_DAYS;
	if (probe < birth || moment >= limit) return [];

	const monthDays = yearDays / 12;
	const date = (tick: number): number => birth + (tick * monthDays) / TICKS_PER_MONTH;
	const visible = (tick: number): boolean => date(tick) < limit;
	// Periods are contiguous, so the last one that has started contains the probe.
	const activeIn = (periods: readonly TickPeriod[]): number =>
		Math.max(0, periods.filter(({ from }) => date(from) <= probe).length - 1);
	const level = (periods: readonly TickPeriod[], active: number): ReleaseLevel => ({
		periods: periods.map(({ from, to, sign, bond }) => ({
			start: date(from),
			end: date(to),
			sign,
			ruler: TRADITIONAL_RULERS[sign],
			bond
		})),
		active
	});

	let periods = topPeriods(first, visible);
	let active = activeIn(periods);
	const levels = [level(periods, active)];
	for (const unit of CHILD_UNITS) {
		periods = childPeriods(periods[active], unit, visible);
		active = activeIn(periods);
		levels.push(level(periods, active));
	}
	return levels;
}
