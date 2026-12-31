// release78.mjs
// Zodiacal releasing from Spirit and Fortune, levels 1 to 4. Pure, no imports.
// Boundaries are counted in integer ticks (1 tick = 1/144 month), so clipping is exact
// and rounding can never create sliver periods. Dates are derived only at the edge.

const RULERS = [4, 3, 2, 1, 0, 2, 3, 4, 5, 6, 6, 5];
const YEARS = [15, 8, 20, 25, 19, 20, 8, 15, 12, 27, 30, 12];

const TICKS_PER_MONTH = 144;
/** Ticks per count at levels 1 to 4: year, month, 1/12 month, 1/144 month. */
const UNITS = [12 * TICKS_PER_MONTH, TICKS_PER_MONTH, TICKS_PER_MONTH / 12, 1];
const CYCLE = YEARS.reduce((sum, years) => sum + years, 0) * UNITS[0];
const MAX_JD = 1e7;

function checkDate(name, value) {
	if (!Number.isFinite(value) || Math.abs(value) > MAX_JD) {
		throw new RangeError(`${name} must be a finite Julian date`);
	}
}

function checkSign(name, value) {
	if (!Number.isInteger(value) || value < 0 || value > 11) {
		throw new RangeError(`${name} must be a sign index from 0 to 11`);
	}
}

function validate({ birth, start, end, chart, monthDays }) {
	checkDate('birth', birth);
	checkDate('start', start);
	checkDate('end', end);
	if (start >= end) throw new RangeError('start must be before end');
	if (!chart || typeof chart !== 'object') throw new TypeError('chart is required');
	checkSign('chart.spirit', chart.spirit);
	checkSign('chart.fortune', chart.fortune);
	if (!Number.isFinite(monthDays) || monthDays < 28 || monthDays > 31) {
		throw new RangeError('monthDays must be between 28 and 31');
	}
}

/** Level 1 periods in view. Skips whole 211-year cycles, never jumps. */
function topPeriods(lot, view) {
	// One cycle of slack absorbs rounding; the view check drops anything extra.
	const cycle = Math.max(0, Math.floor(view.firstTick / CYCLE) - 1);
	const periods = [];
	let from = cycle * CYCLE;
	for (let i = 0; view.date(from) < view.end; i += 1) {
		const sign = (lot + i) % 12;
		const to = from + YEARS[sign] * UNITS[0];
		if (view.shows(from, to)) periods.push({ from, to, sign, bond: false });
		from = to;
	}
	return periods;
}

/**
 * Subperiods of one parent that are in view.
 * The longest parent (30) spans 360 child counts and a full round takes 211,
 * so a parent can hold at most one jump.
 */
function childPeriods(parent, unit, view) {
	const periods = [];
	let from = parent.from;
	for (let i = 0; from < parent.to && view.date(from) < view.end; i += 1) {
		const sign = (parent.sign + i + (i >= 12 ? 6 : 0)) % 12;
		const to = Math.min(from + YEARS[sign] * unit, parent.to);
		if (view.shows(from, to)) periods.push({ from, to, sign, bond: i === 12 });
		from = to;
	}
	return periods;
}

/**
 * @param {{birth: number, start: number, end: number,
 *   chart: {spirit: number, fortune: number}, monthDays?: number, levels?: 2 | 4}} options
 * @returns Spirit then Fortune, two or four levels per lot
 */
export function release78({ birth, start, end, chart, monthDays = 30, levels = 4 } = {}) {
	validate({ birth, start, end, chart, monthDays });
	if (levels !== 2 && levels !== 4) throw new RangeError('Expected two or four levels');

	const date = (tick) => birth + (tick * monthDays) / TICKS_PER_MONTH;
	const view = {
		end,
		date,
		firstTick: ((start - birth) / monthDays) * TICKS_PER_MONTH,
		shows: (from, to) => date(to) > start && date(from) < end
	};

	const rows = [];
	let id = 0;
	for (const [sub, lot] of [
		['Spirit', chart.spirit],
		['Fortune', chart.fortune]
	]) {
		let periods = topPeriods(lot, view);
		UNITS.slice(0, levels).forEach((unit, level) => {
			// Only periods already in view are subdivided.
			if (level > 0) periods = periods.flatMap((parent) => childPeriods(parent, unit, view));
			rows.push({
				name: `Level ${level + 1}`,
				sub,
				minor: false,
				segments: periods.map(({ from, to, sign, bond }) => ({
					id: id++,
					start: date(from),
					end: date(to),
					sign,
					planet: RULERS[sign],
					bond
				}))
			});
		});
	}
	return rows;
}

/** Segment containing `time` in each row (start inclusive, end exclusive), or null. */
export function active78(rows, time) {
	if (!Array.isArray(rows)) throw new TypeError('rows must be an array');
	if (!Number.isFinite(time)) throw new RangeError('time must be a finite Julian date');
	return rows.map(({ segments }) => {
		let low = 0;
		let high = segments.length;
		while (low < high) {
			const middle = (low + high) >> 1;
			if (segments[middle].end <= time) low = middle + 1;
			else high = middle;
		}
		const segment = segments[low];
		return segment && segment.start <= time ? segment : null;
	});
}

// Locate a bond without materialising years of daily periods. Each child row
// can jump only after 211 of its units, strictly inside the parent's span.
export function nextBond78({ birth, chart, monthDays = 30 }, time, row, limit) {
	if (!Number.isInteger(row) || row < 0 || row > 7 || time >= limit) return null;
	const level = Math.max(1, row % 4),
		lot = row < 4 ? chart.spirit : chart.fortune;
	const end = limit;
	validate({ birth, start: time, end, chart, monthDays });
	const date = (tick) => birth + (tick * monthDays) / TICKS_PER_MONTH;
	const view = {
		end,
		date,
		firstTick: ((time - birth) * TICKS_PER_MONTH) / monthDays,
		shows: (a, b) => date(b) > time && date(a) < end
	};
	function visit(parent, depth) {
		if (depth === level) {
			const tick = parent.from + (CYCLE / UNITS[0]) * UNITS[level];
			const at = date(tick);
			return tick < parent.to && at > time && at <= limit
				? { at, sign: (parent.sign + 6) % 12, row: row - (row % 4) + level }
				: null;
		}
		for (const child of childPeriods(parent, UNITS[depth], view)) {
			const result = visit(child, depth + 1);
			if (result) return result;
		}
		return null;
	}
	for (const parent of topPeriods(lot, view)) {
		const result = visit(parent, 1);
		if (result) return result;
	}
	return null;
}
