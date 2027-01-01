// Planetary returns: the moments a planet is back at its birth longitude, in the chart's own zodiac (a sidereal chart
// uses the ayanamsa of each moment). Calculated on the device: nothing here is sent or logged.
//
// Clustering. A planet that turns retrograde near its birth degree crosses it up to three times. Passes of one such
// loop are one cluster. `findReturns` gives whole clusters: the latest one that has begun by the anchor (with its later
// passes, when the anchor is inside the loop) and the first one that begins after the anchor.
//
// Birth. The birth moment and everything before it are left out. When the birth falls inside a retrograde loop, the
// passes of that loop still ahead form the first cluster, only months after birth.
//
// Range. The bundled Swiss Ephemeris files cover 1800 to 2399. No position outside that range is asked for. An anchor
// outside it, or before birth, is moved to the nearest usable moment. A cluster that the end of the range could cut
// short is left out.
import { preparePositionsFor } from './ephemeris';
import { julianDayUT } from './julian';
import type { Chart } from './types';

export const RETURN_BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const;
export type ReturnBody = (typeof RETURN_BODIES)[number];

export interface ReturnPass {
	/** Julian Day (UT). */
	jd: number;
	/** Whether the planet crosses its birth degree moving backwards. */
	retrograde: boolean;
}

type Position = { lon: number; speed: number };

/** A day inside the files' limits, which leaves room for ΔT. */
const MIN_JD = julianDayUT(1800, 1, 2, 0);
const MAX_JD = julianDayUT(2399, 12, 31, 0);

/**
 * In days. `step` is the search grid: shorter than the planet's retrograde phase, so a cell holds at most one station.
 * `join` separates clusters: longer than any gap between passes of one loop, shorter than the time to go round the
 * zodiac again. The Sun and Moon never turn retrograde, so each of their returns stands alone.
 */
const PLAN: Record<ReturnBody, { step: number; join: number }> = {
	sun: { step: 10, join: 0 },
	moon: { step: 2, join: 0 },
	mercury: { step: 6, join: 120 },
	venus: { step: 10, join: 180 },
	mars: { step: 16, join: 300 },
	jupiter: { step: 30, join: 400 },
	saturn: { step: 30, join: 400 }
};

/** Birth times are given to the minute, so a crossing within a minute of birth is the birth itself. */
const BIRTH_DAYS = 1 / 1440;
/** Degrees. A station this close to the birth degree touches it once. */
const TOUCH = 1e-9;
/** Grid cells searched before the browser gets a turn. */
const CHUNK = 40;

/** Signed difference between two longitudes, -180 to 180. */
const signed = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** Lets the browser draw and handle input, then stops the search if it is no longer wanted. */
async function pause(signal: AbortSignal): Promise<void> {
	await new Promise<void>((resolve) => setTimeout(resolve, 0));
	signal.throwIfAborted();
}

/** The moment between a and b where `before` stops being true, to the resolution of a Julian Day. */
function boundary(a: number, b: number, before: (jd: number) => boolean): number {
	for (;;) {
		const mid = (a + b) / 2;
		if (mid <= a || mid >= b) return b;
		if (before(mid)) a = mid;
		else b = mid;
	}
}

/** The passes between a and b, which hold at most one station. */
function passesBetween(a: number, b: number, target: number, at: (jd: number) => Position): ReturnPass[] {
	const gap = (jd: number) => signed(at(jd).lon - target);

	// Between stations the planet moves one way, so it crosses the birth degree at most once.
	const crossing = (from: number, to: number): ReturnPass[] => {
		const start = gap(from);
		const end = gap(to);
		const above = start >= 0;
		// A jump of about 360° is the wrap opposite the birth degree, not a crossing.
		if (above === end >= 0 || Math.abs(end - start) >= 180) return [];
		return [{ jd: boundary(from, to, (jd) => gap(jd) >= 0 === above), retrograde: above }];
	};

	const backwards = at(a).speed < 0;
	if (backwards === at(b).speed < 0) return crossing(a, b);
	const station = boundary(a, b, (jd) => at(jd).speed < 0 === backwards);
	if (Math.abs(gap(station)) <= TOUCH) return [{ jd: station, retrograde: false }];
	return [...crossing(a, station), ...crossing(station, b)];
}

/** Sorted passes grouped into clusters. */
function clustersOf(passes: ReturnPass[], join: number): ReturnPass[][] {
	const out: ReturnPass[][] = [];
	for (const pass of passes) {
		const cluster = out.at(-1);
		const last = cluster?.at(-1);
		if (cluster && last && pass.jd - last.jd <= join) cluster.push(pass);
		else out.push([pass]);
	}
	return out;
}

/**
 * The return clusters on either side of a moment, as sorted passes (see the notes at the top of this file). Needs
 * `initCharts()` first. Rejects with the signal's reason when aborted, and with a RangeError when the anchor is not
 * a finite number or the birth is outside 1800 to 2399.
 */
export async function findReturns(
	chart: Chart,
	body: ReturnBody,
	anchor: number,
	signal: AbortSignal
): Promise<ReturnPass[]> {
	signal.throwIfAborted();
	const birth = chart.input.jdUT;
	if (!Number.isFinite(anchor)) throw new RangeError('The anchor must be a finite Julian Day');
	if (!(birth >= MIN_JD && birth < MAX_JD)) throw new RangeError('The birth is outside the ephemeris range');
	const target = chart.points.find((p) => p.id === body)?.lon;
	if (target === undefined) throw new Error(`The chart has no ${body}`);

	const zodiac = chart.input.settings.zodiac;
	const { step, join } = PLAN[body];
	const from = Math.min(MAX_JD, Math.max(birth, anchor));

	// The grid is fixed in absolute time, so every anchor finds the same moments for the same pass.
	let searched = 0;
	const cell = async (k: number): Promise<ReturnPass[]> => {
		if (searched++ % CHUNK === 0) await pause(signal);
		const a = Math.max(birth, k * step);
		const b = Math.min(MAX_JD, (k + 1) * step);
		if (a >= b) return [];
		const position = await preparePositionsFor(a, b);
		signal.throwIfAborted();
		return passesBetween(a, b, target, (jd) => position(jd, body, zodiac)).filter((p) => p.jd > birth + BIRTH_DAYS);
	};
	const home = Math.floor(from / step);
	const passes = await cell(home);

	// Back until the cluster at or before the anchor has no earlier pass.
	const firstCell = Math.floor(birth / step);
	for (let k = home - 1; k >= firstCell; k--) {
		const oldest = passes.at(0);
		if (oldest && oldest.jd <= from && (k + 1) * step < oldest.jd - join) break;
		passes.unshift(...(await cell(k)));
	}

	// Forward until the first cluster after the anchor has no later pass.
	const isNext = (cluster: ReturnPass[]) => cluster[0].jd > from;
	const lastCell = Math.floor(MAX_JD / step);
	for (let k = home + 1; k <= lastCell; k++) {
		const last = clustersOf(passes, join).find(isNext)?.at(-1);
		if (last && k * step > last.jd + join) break;
		passes.push(...(await cell(k)));
	}

	const clusters = clustersOf(passes, join);
	const prior = clusters.filter((c) => !isNext(c)).slice(-1);
	const next = clusters.filter(isNext).slice(0, 1);
	return [...prior, ...next].filter((c) => c[c.length - 1].jd + join <= MAX_JD).flat();
}
