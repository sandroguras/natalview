// Combined electional search. Each sky condition is a set of arcs on a moving angle (or the sign of a speed).
// Conditions run one after another inside the surviving windows, so an overlap can be as narrow as the edge
// precision (about 0.1 s) without being missed. Horizon and house conditions depend on the place: see electionLocal.
import { filterLocal } from './electionLocal';
import { PLANETS, type Condition, type Planet, type SearchControl, type WindowJD } from './electionTypes';
import { bodyPosition } from './ephemeris';
import type { Chart, Zodiac } from './types';

type LocalCondition = Extract<Condition, { kind: 'horizon' | 'house' }>;
type SkyCondition = Exclude<Condition, LocalCondition>;

/** Conservative bounds on geocentric longitude acceleration, degrees per day squared. */
const ACCELERATION: Record<Planet, number> = {
	sun: 0.002,
	moon: 0.8,
	mercury: 0.5,
	venus: 0.1,
	mars: 0.04,
	jupiter: 0.01,
	saturn: 0.005,
	uranus: 0.003,
	neptune: 0.002,
	pluto: 0.002
};
const ANGLES = [0, 60, 90, 120, 180];
const MAX_CONDITIONS = 8;
const MAX_DAYS = 365;
const MAX_STEP = 4; // days
const EDGE = 1e-6; // days, about 0.09 s
const TOLERANCE = 1e-10; // degrees, absorbs rounding on an exact boundary
const PAD = 1e-9; // degrees
const FLAT = 1e-6; // degrees, spread below which a cell is settled by probing its extremum
const MIN_ANGLE_CELL = 1e-4; // days
const MIN_MOTION_CELL = 0.01; // days
const SLICE = 15; // ms of work between pauses

const norm = (x: number) => ((x % 360) + 360) % 360;
const wrap = (x: number) => norm(x + 180) - 180;
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** The followed quantity and its rate. For a motion condition the quantity is the speed and the rate is unused. */
interface Reading {
	x: number;
	rate: number;
}
interface Sample extends Reading {
	t: number;
	on: boolean;
}
interface Track {
	acc: number;
	read: (t: number) => Reading;
	/** Degrees where the condition starts or stops; null for a motion condition, which changes at speed zero. */
	edges: number[] | null;
	on: (x: number) => boolean;
}

function check(ok: boolean, message: string): void {
	if (!ok) throw new TypeError(message);
}

const isPlanet = (id: unknown) => PLANETS.some((planet) => planet === id);
const isIndex = (value: number, from: number, to: number) => Number.isInteger(value) && value >= from && value <= to;

function validate(c: Condition): void {
	check(typeof c === 'object' && c !== null, 'Invalid condition');
	if (c.kind !== 'phase') check(isPlanet(c.body), 'Invalid body');
	switch (c.kind) {
		case 'sign':
			return check(isIndex(c.sign, 0, 11), 'Invalid sign');
		case 'aspect':
			check(isPlanet(c.other) && c.other !== c.body, 'Invalid other body');
			check(ANGLES.includes(c.angle), 'Invalid aspect angle');
			return check(Number.isFinite(c.orb) && c.orb >= 0.1 && c.orb <= 10, 'Invalid orb');
		case 'motion':
			return check(typeof c.retro === 'boolean', 'Invalid motion');
		case 'phase':
			return check(typeof c.waxing === 'boolean', 'Invalid phase');
		case 'horizon':
			return check(typeof c.above === 'boolean', 'Invalid horizon');
		case 'house':
			return check(isIndex(c.house, 1, 12), 'Invalid house');
		default:
			throw new TypeError('Unknown condition kind');
	}
}

const isLocal = (c: Condition): c is LocalCondition => c.kind === 'horizon' || c.kind === 'house';
const isSky = (c: Condition): c is SkyCondition => !isLocal(c);

function trackOf(c: SkyCondition, zodiac: Zodiac): Track {
	const at = (t: number, body: Planet) => {
		const p = bodyPosition(t, body, zodiac);
		if (!Number.isFinite(p.lon) || !Number.isFinite(p.speed)) throw new RangeError(`No position for ${body}`);
		return p;
	};
	const between = (a: Planet, b: Planet) => (t: number) => {
		const p = at(t, a);
		const q = at(t, b);
		return { x: p.lon - q.lon, rate: p.speed - q.speed };
	};
	switch (c.kind) {
		case 'sign': {
			const from = c.sign * 30;
			return {
				acc: ACCELERATION[c.body],
				read: (t) => {
					const p = at(t, c.body);
					return { x: p.lon, rate: p.speed };
				},
				edges: [from, from + 30],
				on: (x) => norm(x - from + TOLERANCE) < 30
			};
		}
		case 'aspect': {
			const centres = c.angle % 180 === 0 ? [c.angle] : [c.angle, -c.angle];
			return {
				acc: ACCELERATION[c.body] + ACCELERATION[c.other],
				read: between(c.body, c.other),
				edges: centres.flatMap((centre) => [centre - c.orb, centre + c.orb]),
				on: (x) => Math.abs(Math.abs(wrap(x)) - c.angle) <= c.orb + TOLERANCE
			};
		}
		case 'phase':
			return {
				acc: ACCELERATION.moon + ACCELERATION.sun,
				read: between('moon', 'sun'),
				edges: [0, 180],
				on: (x) => norm(x + TOLERANCE) < 180 === c.waxing
			};
		case 'motion':
			return {
				acc: ACCELERATION[c.body],
				read: (t) => ({ x: at(t, c.body).speed, rate: 0 }),
				edges: null,
				on: (x) => x < -1e-12 === c.retro
			};
	}
}

/** Number of condition boundaries inside an unwrapped angular range. */
function crossings(edges: readonly number[], lo: number, hi: number): number {
	let n = 0;
	for (const e of edges) {
		n += Math.max(0, Math.floor((hi + PAD - e) / 360) - Math.ceil((lo - PAD - e) / 360) + 1);
	}
	return n;
}

/** "steady": at most one change, "split": undecided, "probe": too flat or small to split. */
function classify(track: Track, p: Sample, q: Sample): 'steady' | 'split' | 'probe' {
	const h = q.t - p.t;
	if (!track.edges) {
		const acc = Math.max(track.acc, (2 * Math.abs(q.x - p.x)) / h);
		if (Math.abs(p.x + q.x) > acc * h) return 'steady';
		return h <= MIN_MOTION_CELL ? 'probe' : 'split';
	}
	const mean = (p.rate + q.rate) / 2;
	const expected = p.x + mean * h;
	const miss = wrap(q.x - expected);
	const end = expected + miss;
	// Samples that contradict the bound raise it for this cell.
	const acc = Math.max(track.acc, (2 * Math.abs(q.rate - p.rate)) / h, (8 * Math.abs(miss)) / (h * h));
	const small = h <= MIN_ANGLE_CELL;
	if (Math.abs(mean) > (acc * h) / 2 + PAD) {
		// The angle is monotonic here, so the end values give the exact range.
		if (crossings(track.edges, Math.min(p.x, end), Math.max(p.x, end)) <= 1) return 'steady';
		return small ? 'probe' : 'split';
	}
	// Taylor range: the left half from p, the right half from q.
	const s = h / 2;
	const bulge = (acc * s * s) / 2;
	const lo = Math.min(p.x, p.x + p.rate * s, end, end - q.rate * s) - bulge;
	const hi = Math.max(p.x, p.x + p.rate * s, end, end - q.rate * s) + bulge;
	if (crossings(track.edges, lo, hi) === 0) return 'steady';
	return small || hi - lo <= FLAT ? 'probe' : 'split';
}

/** Samples that expose a brief excursion around the extremum of a tiny cell. */
function probes(track: Track, p: Sample, q: Sample, sample: (t: number) => Sample): Sample[] {
	const h = q.t - p.t;
	const mid = sample(p.t + h / 2);
	let t = NaN;
	if (!track.edges) {
		const bend = p.x - 2 * mid.x + q.x;
		if (bend !== 0) t = mid.t + (h * (p.x - q.x)) / (4 * bend);
	} else if (p.rate * q.rate < 0) {
		t = p.t + (h * p.rate) / (p.rate - q.rate);
	}
	if (!(t > p.t && t < q.t) || t === mid.t) return [mid];
	const peak = sample(t);
	return t < mid.t ? [peak, mid] : [mid, peak];
}

/** The parts of one window where the condition holds. `tick` runs after every cell with the time reached. */
async function filterWindow(track: Track, range: WindowJD, tick: (t: number) => Promise<void>): Promise<WindowJD[]> {
	const out: WindowJD[] = [];
	const step = Math.min(MAX_STEP, Math.sqrt(4 / track.acc));
	const sample = (t: number): Sample => {
		const { x, rate } = track.read(t);
		return { t, x, rate, on: track.on(x) };
	};
	let left = sample(range.start);
	let open = left.t;

	// Record the change between two samples, refined by bisection.
	const settle = (p: Sample, q: Sample) => {
		if (p.on === q.on) return;
		let a = p.t;
		let b = q.t;
		while (b - a > EDGE) {
			const m = (a + b) / 2;
			if (track.on(track.read(m).x) === p.on) a = m;
			else b = m;
		}
		if (q.on) open = b;
		else if (a > open) out.push({ start: open, end: a });
	};

	const pending: Sample[] = []; // right-hand samples still to reach, nearest last
	while (left.t < range.end) {
		const right = pending.pop() ?? sample(Math.min(left.t + step, range.end));
		const verdict = classify(track, left, right);
		if (verdict === 'split') {
			pending.push(right, sample((left.t + right.t) / 2));
		} else {
			let previous = left;
			if (verdict === 'probe') {
				for (const p of probes(track, left, right, sample)) {
					settle(previous, p);
					previous = p;
				}
			}
			settle(previous, right);
			left = right;
		}
		await tick(left.t);
	}
	if (left.on && range.end > open) out.push({ start: open, end: range.end });
	return out;
}

/**
 * The continuous windows inside `range` where every condition holds, in time order. Signs follow the chart's zodiac.
 * Rejects with the signal's reason when aborted, a TypeError for malformed input and a RangeError for a range that is
 * too long. Needs `initEphemeris()` first.
 */
export async function searchElection(
	chart: Chart,
	range: WindowJD,
	conditions: readonly Condition[],
	control: SearchControl
): Promise<WindowJD[]> {
	const { signal, progress } = control;
	signal.throwIfAborted();
	const { start, end } = range;
	check(Number.isFinite(start) && Number.isFinite(end) && end > start, 'Invalid time range');
	if (end - start > MAX_DAYS + EDGE) throw new RangeError(`The range is limited to ${MAX_DAYS} days`);
	check(
		Array.isArray(conditions) && conditions.length >= 1 && conditions.length <= MAX_CONDITIONS,
		`Between 1 and ${MAX_CONDITIONS} conditions are required`
	);
	conditions.forEach(validate);

	const { zodiac } = chart.input.settings;
	// Slow conditions first: they are cheap and narrow the range for the fast ones.
	const tracks = conditions
		.filter(isSky)
		.map((c) => trackOf(c, zodiac))
		.sort((a, b) => a.acc - b.acc);
	const local = conditions.filter(isLocal);

	let reached = 0;
	const report = (fraction: number) => {
		reached = Math.max(reached, Math.min(1, fraction));
		progress(reached);
	};
	report(0);
	// Give the caller a chance to cancel before any work, however short the search is.
	await pause();
	signal.throwIfAborted();

	let windows: WindowJD[] = [{ start, end }];
	let sliceStart = Date.now();
	for (const [i, track] of tracks.entries()) {
		const tick = async (t: number) => {
			if (Date.now() - sliceStart < SLICE) return;
			signal.throwIfAborted();
			report((i + (t - start) / (end - start)) / conditions.length);
			await pause();
			signal.throwIfAborted();
			sliceStart = Date.now();
		};
		const next: WindowJD[] = [];
		for (const window of windows) next.push(...(await filterWindow(track, window, tick)));
		windows = next;
		signal.throwIfAborted();
		if (!windows.length) break;
	}

	if (local.length && windows.length) {
		const done = tracks.length / conditions.length;
		windows = await filterLocal(chart, windows, local, {
			signal,
			progress: (fraction) => report(done + fraction * (1 - done))
		});
		signal.throwIfAborted();
	}
	report(1);
	signal.throwIfAborted();
	return windows;
}
