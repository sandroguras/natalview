import { PLANETS, type Condition, type Planet, type SearchControl, type WindowJD } from './electionTypes';
import { bodyPosition, equatorialPosition, houseData, siderealTimeDeg } from './ephemeris';
import type { Chart, ChartInput } from './types';

/** Days; cells are subdivided adaptively. */
const HORIZON_STEP = 1 / 24;
/** Days. Up to 60° latitude the Ascendant turns under 1600° a day, so a cell holds at most one Ascendant ingress. */
const HOUSE_STEP = 1 / 90;
/** Bound on |d² sin(altitude)/dt²| per day²; diurnal motion gives about 40. */
const CURVATURE = 50;
/** Days, about 0.09 s. */
const MIN_CELL = 1e-6;
/** Days, about 1 ms. */
const ROOT_EPS = 1e-8;
/** Days, about 9 ms; shorter pieces are root-finding residue. */
const SLIVER = 1e-7;
const MAX_DAYS = 365;
const MAX_CONDITIONS = 8;
/** Near the polar circles the Ascendant races and can jump, so houses are searched only up to here. */
const MAX_HOUSE_LATITUDE = 60;
const SLICE_MS = 15;
const RAD = Math.PI / 180;

type LocalCondition = Extract<Condition, { kind: 'horizon' | 'house' }>;
type HorizonCondition = Extract<Condition, { kind: 'horizon' }>;
type HouseCondition = Extract<Condition, { kind: 'house' }>;
type Emit = (from: number, to: number, ok: boolean) => void;

interface Rule<S> {
	step: number;
	read: (t: number) => S;
	/** Splits the cell from a to b into consecutive pieces, given the samples at both ends. */
	cell: (a: number, atA: S, b: number, atB: S, emit: Emit) => void;
}

interface HouseSample {
	asc: number;
	lon: number;
	speed: number;
}

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const signOf = (degrees: number) => mod12(Math.floor(degrees / 30));
const isLocal = (c: Condition): c is LocalCondition => c.kind === 'horizon' || c.kind === 'house';

/** Checks the windows and joins those that touch, so a result never breaks at an input seam. */
function joinWindows(windows: readonly WindowJD[]): WindowJD[] {
	const joined: WindowJD[] = [];
	let total = 0;
	for (const { start, end } of windows) {
		if (!Number.isFinite(start) || !Number.isFinite(end))
			throw new TypeError('Each window needs finite start and end');
		if (end <= start) throw new RangeError('Window end must be after its start');
		const last = joined.at(-1);
		if (last && start < last.end) throw new RangeError('Windows must be sorted and not overlap');
		total += end - start;
		if (last && last.end === start) last.end = end;
		else joined.push({ start, end });
	}
	if (total > MAX_DAYS + 1e-6) throw new RangeError(`Windows exceed ${MAX_DAYS} days`);
	return joined;
}

function checkConditions({ lat, lon }: ChartInput, conditions: readonly LocalCondition[]) {
	if (!conditions.length) return;
	if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon)) {
		throw new RangeError('The chart needs valid coordinates');
	}
	for (const c of conditions) {
		if (!PLANETS.includes(c.body)) throw new RangeError('Unknown body');
		if (c.kind === 'horizon') continue;
		if (!Number.isInteger(c.house) || c.house < 1 || c.house > 12) throw new RangeError('House must be 1 to 12');
		if (Math.abs(lat) > MAX_HOUSE_LATITUDE) {
			throw new RangeError(
				`House conditions need a latitude within ${MAX_HOUSE_LATITUDE} degrees of the equator`
			);
		}
	}
}

/** The flag is false at a and true at b. Returns the true side, so a window's start always satisfies its condition. */
function bisect(flag: (t: number) => boolean, a: number, b: number): number {
	while (b - a > ROOT_EPS) {
		const mid = a + (b - a) / 2;
		if (mid <= a || mid >= b) break;
		if (flag(mid)) b = mid;
		else a = mid;
	}
	return b;
}

/**
 * Appends every zero crossing of f in [a, b], in order. The curvature bound decides when a cell is settled:
 * - Same signs: linear interpolation is off by at most C·h²/8, so larger end values exclude a root.
 * - Opposite signs: f′ differs from the mean slope by at most C·h/2, so a steeper cell is monotonic.
 * Anything else is split, which closes in on grazing extrema.
 */
function findCrossings(f: (t: number) => number, a: number, fa: number, b: number, fb: number, out: number[]) {
	const h = b - a;
	const up = fa > 0;
	const bend = CURVATURE * h * h;
	if (up === fb > 0) {
		if (h <= MIN_CELL || Math.min(Math.abs(fa), Math.abs(fb)) > bend / 8) return;
	} else if (h <= MIN_CELL || Math.abs(fb - fa) > bend / 2) {
		out.push(bisect((t) => f(t) > 0 !== up, a, b));
		return;
	}
	const mid = a + h / 2;
	const fm = f(mid);
	findCrossings(f, a, fa, mid, fm, out);
	findCrossings(f, mid, fm, b, fb, out);
}

/** Sine of the geocentric altitude of the body's centre, without refraction. */
function altitudeSine(t: number, body: Planet, lat: number, lon: number): number {
	const { ra, dec } = equatorialPosition(t, body);
	const hourAngle = siderealTimeDeg(t) + lon - ra;
	return (
		Math.sin(lat * RAD) * Math.sin(dec * RAD) +
		Math.cos(lat * RAD) * Math.cos(dec * RAD) * Math.cos(hourAngle * RAD)
	);
}

function horizonRule({ body, above }: HorizonCondition, { lat, lon }: ChartInput): Rule<number> {
	const read = (t: number) => altitudeSine(t, body, lat, lon);
	return {
		step: HORIZON_STEP,
		read,
		cell(a, fa, b, fb, emit) {
			const cuts: number[] = [];
			findCrossings(read, a, fa, b, fb, cuts);
			let ok = fa > 0 === above;
			let from = a;
			for (const cut of cuts) {
				emit(from, cut, ok);
				from = cut;
				ok = !ok;
			}
			emit(from, b, ok);
		}
	};
}

/** Whole-sign houses, whatever house system the chart itself uses. */
function houseRule({ body, house }: HouseCondition, { lat, lon, settings }: ChartInput): Rule<HouseSample> {
	const { zodiac } = settings;
	const read = (t: number): HouseSample => {
		const position = bodyPosition(t, body, zodiac);
		const { asc } = houseData(t, lat, lon, 'whole-sign', zodiac);
		return { asc: signOf(asc), lon: signOf(position.lon), speed: position.speed };
	};
	const matches = (asc: number, bodySign: number) => 1 + mod12(bodySign - asc) === house;
	const monotone = (a: number, p: HouseSample, b: number, q: HouseSample, emit: Emit) => {
		const before = matches(p.asc, p.lon);
		const ascFirst = matches(q.asc, p.lon);
		const lonFirst = matches(p.asc, q.lon);
		const after = matches(q.asc, q.lon);
		if (before === ascFirst && before === lonFirst && before === after) {
			emit(a, b, before);
			return;
		}
		// Locate each ingress separately: together they can cancel out in the house number.
		const ascCut = p.asc === q.asc ? b : bisect((t) => read(t).asc !== p.asc, a, b);
		const lonCut = p.lon === q.lon ? b : bisect((t) => read(t).lon !== p.lon, a, b);
		const first = Math.min(ascCut, lonCut);
		const second = Math.max(ascCut, lonCut);
		emit(a, first, before);
		emit(first, second, ascCut < lonCut ? ascFirst : lonFirst);
		emit(second, b, after);
	};
	return {
		step: HOUSE_STEP,
		read,
		cell(a, p, b, q, emit) {
			// A planet can enter a sign and turn back within one cell at a station.
			if (p.speed * q.speed < 0) {
				const turn = bisect((t) => read(t).speed < 0 !== p.speed < 0, a, b);
				const mid = read(turn);
				monotone(a, p, turn, mid, emit);
				monotone(turn, mid, b, q, emit);
			} else monotone(a, p, b, q, emit);
		}
	};
}

/** Keeps the parts of the windows where the rule holds. `tick` gets the share of the windows scanned so far. */
async function scan<S>(
	rule: Rule<S>,
	windows: readonly WindowJD[],
	tick: (fraction: number) => Promise<void> | undefined
): Promise<WindowJD[]> {
	const total = windows.reduce((sum, w) => sum + w.end - w.start, 0);
	const kept: WindowJD[] = [];
	let finished = 0;
	for (const { start, end } of windows) {
		const length = end - start;
		const count = Math.max(1, Math.ceil(length / rule.step));
		const pieces: WindowJD[] = [];
		const emit: Emit = (from, to, ok) => {
			if (!ok || to <= from) return;
			const last = pieces.at(-1);
			if (last && last.end === from) last.end = to;
			else pieces.push({ start: from, end: to });
		};
		let a = start;
		let atA = rule.read(a);
		for (let i = 1; i <= count; i++) {
			const b = i === count ? end : start + (length * i) / count;
			const atB = rule.read(b);
			rule.cell(a, atA, b, atB, emit);
			a = b;
			atA = atB;
			const pause = tick((finished + b - start) / total);
			if (pause) await pause;
		}
		for (const piece of pieces) {
			const whole = piece.start === start && piece.end === end;
			if (whole || piece.end - piece.start > SLIVER) kept.push(piece);
		}
		finished += length;
	}
	return kept;
}

/**
 * Keeps the parts of the windows where every horizon and house condition holds at the chart's coordinates. Other
 * kinds of condition are left to their own filters and do not narrow the result. Windows must be sorted and must not
 * overlap; the results are continuous times, not rounded to minutes. Needs `initEphemeris()` first. An aborted
 * search rejects with `signal.reason`.
 */
export async function filterLocal(
	chart: Chart,
	windows: readonly WindowJD[],
	conditions: readonly Condition[],
	{ signal, progress }: SearchControl
): Promise<WindowJD[]> {
	signal.throwIfAborted();
	if (conditions.length > MAX_CONDITIONS) throw new RangeError(`Use at most ${MAX_CONDITIONS} conditions`);
	let current = joinWindows(windows);
	const local = conditions.filter(isLocal);
	checkConditions(chart.input, local);

	// Horizon passes need fewer samples, so they narrow the windows first.
	const ordered = [...local.filter((c) => c.kind === 'horizon'), ...local.filter((c) => c.kind === 'house')];

	let sliceStart = performance.now();
	const breathe = async (fraction: number) => {
		progress(Math.min(1, fraction));
		await new Promise<void>((resolve) => setTimeout(resolve, 0));
		signal.throwIfAborted();
		sliceStart = performance.now();
	};

	for (const [index, condition] of ordered.entries()) {
		if (!current.length) break;
		const tick = (fraction: number) =>
			performance.now() - sliceStart >= SLICE_MS ? breathe((index + fraction) / ordered.length) : undefined;
		current =
			condition.kind === 'horizon'
				? await scan(horizonRule(condition, chart.input), current, tick)
				: await scan(houseRule(condition, chart.input), current, tick);
	}

	signal.throwIfAborted();
	progress(1);
	return current;
}
