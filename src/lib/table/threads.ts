// Threads of Time: the paths of Jupiter to Pluto through years of a life, wound around a cylinder whose axis is time.
// Calculated on the device: nothing here is sent or logged.
import { MINUTE, SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import { bodyPosition } from '$lib/astro/ephemeris';
import { TRANSIT_BODIES, type TransitBody } from '$lib/astro/transits';
import type { Chart } from '$lib/astro/types';

export type ThreadYears = 10 | 30 | 100;

export interface ThreadPoint {
	/** Julian Day (UT). */
	jd: number;
	/** Degrees from 0 up to 360, in the chart's zodiac. They wrap at 0° Aries. */
	lon: number;
}

export interface ThreadTrack {
	id: TransitBody;
	/** The planet's longitude in the birth chart. */
	natal: number;
	/** Its longitude at the selected moment, which may lie outside the view. */
	current: number;
	points: ThreadPoint[];
}

export interface Threads {
	start: number;
	end: number;
	/** Empty when there is nothing to show; `start` and `end` are then both the selected moment. */
	tracks: ThreadTrack[];
}

const YEAR = 365.25;
/** Days between samples. The 28-day grid is part of the weekly one, so the views share their samples. */
const STEP: Record<ThreadYears, number> = { 10: 7, 30: 7, 100: 28 };
/** Moments kept. Must stay above the longest view's (30 years of weeks, about 1,570), or it would push out its own. */
const MAX_CACHED = 4096;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * The threads of one chart. A view is `years` long with the moment in the middle, and slides to stay within
 * [first, last] and the ephemeris' range; when these are shorter than the view, it covers all of them. All moments are
 * Julian Days (UT). The points are both ends and a fixed grid between them, so moving the clock calculates only the
 * ends, the moment and the grid points that come into view. Needs `initEphemeris()` first.
 */
export function createThreads(
	chart: Chart
): (moment: number, years: ThreadYears, first: number, last: number) => Threads {
	const { zodiac } = chart.input.settings;
	const natalLons = new Map(chart.points.map((p) => [p.id, p.lon]));
	/** The planets in TRANSIT_BODIES order by Julian Day, least recently used first. */
	const cache = new Map<number, readonly ThreadPoint[]>();

	function calculate(jd: number): readonly ThreadPoint[] {
		return TRANSIT_BODIES.map((body) => {
			const { lon } = bodyPosition(jd, body, zodiac);
			if (!Number.isFinite(lon)) throw new Error(`The ephemeris gave no position for ${body}`);
			// Points are shared between views, so nobody may change them.
			return Object.freeze({ jd, lon });
		});
	}

	function sampleAt(jd: number): readonly ThreadPoint[] {
		const sample = cache.get(jd) ?? calculate(jd);
		cache.delete(jd);
		cache.set(jd, sample);
		if (cache.size > MAX_CACHED) {
			for (const oldest of cache.keys()) {
				cache.delete(oldest);
				break;
			}
		}
		return sample;
	}

	return (moment, years, first, last) => {
		if (![moment, first, last].every(Number.isFinite))
			throw new TypeError('The moments must be finite Julian Days');

		// The ephemeris' upper bound itself has no position, so its last minute is left out.
		const skyEnd = SKY_UNTIL - MINUTE;
		const low = Math.max(first, SKY_FROM);
		const high = Math.min(last, skyEnd);
		if (low >= high || moment < SKY_FROM || moment > skyEnd) return { start: moment, end: moment, tracks: [] };

		const duration = years * YEAR;
		const start = clamp(moment - duration / 2, low, Math.max(low, high - duration));
		const end = Math.min(high, start + duration);

		const step = STEP[years];
		const samples = [sampleAt(start)];
		for (let k = Math.floor(start / step) + 1; k * step < end; k++) samples.push(sampleAt(k * step));
		samples.push(sampleAt(end));
		const now = sampleAt(moment);

		const tracks = TRANSIT_BODIES.flatMap((id, i): ThreadTrack[] => {
			const natal = natalLons.get(id);
			if (natal === undefined) return [];
			return [{ id, natal, current: now[i].lon, points: samples.map((sample) => sample[i]) }];
		});
		return { start, end, tracks };
	};
}

const RAD = Math.PI / 180;
/** The middle of the front ring, and the way from it to the rear one, in the 400 × 300 view. */
const FRONT = { x: 100, y: 125 };
const AXIS = { x: 200, y: 50 };
const RADIUS = 95;
/** Half the width of a ring on screen. */
const HALF_WIDTH = 45;

const axisLength = Math.hypot(AXIS.x, AXIS.y);
/** The direction of the axis on screen. */
const along = { x: AXIS.x / axisLength, y: AXIS.y / axisLength };
/**
 * Seen without perspective, a ring is an ellipse: its long half is the true radius, square to the axis on screen, and
 * its short half lies along the axis. This short half makes the ring exactly HALF_WIDTH wide to each side.
 */
const SHORT = Math.sqrt(HALF_WIDTH ** 2 - (RADIUS * along.y) ** 2) / along.x;

/**
 * Where a longitude at a fraction of the view's time (0 at its start, 1 at its end) lies in the 400 × 300 view: on a
 * cylinder seen from its front end, without perspective. Longitudes run counterclockwise, as on the wheel, and 0° is
 * on the right of a ring; `rotation` turns the cylinder about its axis, counterclockwise too, in degrees.
 */
export function projectThread(lon: number, fraction: number, rotation: number): { x: number; y: number } {
	const angle = (lon + rotation) * RAD;
	const right = SHORT * Math.cos(angle);
	const up = RADIUS * Math.sin(angle);
	return {
		x: FRONT.x + AXIS.x * fraction + along.x * right + along.y * up,
		y: FRONT.y + AXIS.y * fraction + along.y * right - along.x * up
	};
}
