// The moments a slow planet stands exactly at a major aspect to a natal point. Unlike the peaks in transits.ts, which
// may turn just short of the exact degree, every moment here is a real crossing. Calculated on the device: nothing here
// is sent or logged.
import { ASPECT_ANGLES } from '$lib/astro/aspects';
import { MINUTE, SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import { PLANETS } from '$lib/astro/electionTypes';
import { bodyPosition } from '$lib/astro/ephemeris';
import { TRANSIT_BODIES, type TransitBody } from '$lib/astro/transits';
import type { AspectType, BodyId, Chart, Zodiac } from '$lib/astro/types';

export interface SkyPass {
	/** Julian Day (UT). */
	jd: number;
	moving: BodyId;
	natal: BodyId;
	type: AspectType;
}

interface Sample {
	jd: number;
	lon: number;
	speed: number;
}

/** The longest interval that can be asked for, in days. */
export const MAX_PASS_DAYS = 400;
/** A tenth of a second, in days. */
const PRECISION = 0.1 / 86400;

/** Signed difference between two longitudes, -180 to 180. */
const signed = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** The moment between a and b where `before` stops being true. */
function boundary(a: number, b: number, before: (jd: number) => boolean): number {
	while (b - a > PRECISION) {
		const mid = (a + b) / 2;
		if (before(mid)) a = mid;
		else b = mid;
	}
	return (a + b) / 2;
}

function sampleAt(jd: number, body: TransitBody, zodiac: Zodiac): Sample {
	const { lon, speed } = bodyPosition(jd, body, zodiac);
	if (!Number.isFinite(lon) || !Number.isFinite(speed)) throw new Error(`No position for ${body}`);
	return { jd, lon, speed };
}

/**
 * The planet at both ends, on each whole Julian day between them and at its stations, in order. It moves one way
 * between neighbours, so it crosses any degree at most once there.
 */
function samplesOf(body: TransitBody, zodiac: Zodiac, from: number, end: number): Sample[] {
	const out = [sampleAt(from, body, zodiac)];
	const add = (jd: number) => {
		const last = out[out.length - 1];
		const next = sampleAt(jd, body, zodiac);
		const backwards = last.speed < 0;
		if (backwards !== next.speed < 0) {
			const station = boundary(last.jd, jd, (t) => bodyPosition(t, body, zodiac).speed < 0 === backwards);
			if (station > last.jd && station < jd) out.push(sampleAt(station, body, zodiac));
		}
		out.push(next);
	};
	for (let jd = Math.floor(from) + 1; jd < end; jd++) add(jd);
	add(end);
	return out;
}

/** The moments the planet stands at one degree, from the first sample up to but not including the last. */
function crossings(samples: Sample[], target: number, lonAt: (jd: number) => number): number[] {
	const out: number[] = [];
	let before = NaN;
	let start = signed(samples[0].lon - target);
	for (let i = 1; i < samples.length; i++) {
		const a = samples[i - 1];
		const b = samples[i];
		const end = signed(b.lon - target);
		if (start === 0) {
			// Exact at a sample. A station that touches the degree can leave two neighbours at zero: that is one event.
			if (before !== 0) out.push(a.jd);
		} else if (end !== 0) {
			const above = start > 0;
			// A jump of about 360° is the wrap opposite the degree, not a crossing.
			if (above !== end > 0 && Math.abs(end - start) < 180) {
				out.push(boundary(a.jd, b.jd, (jd) => signed(lonAt(jd) - target) > 0 === above));
			}
		}
		before = start;
		start = end;
	}
	return out;
}

/**
 * Every exact major aspect from transiting Jupiter to Pluto to the natal planets, Ascendant and Midheaven in
 * [from, until), in order of time, found to well within a second. Both moments are Julian Days (UT), at most 400 days
 * apart. Both sides are in the chart's own zodiac, and aspects turned off in its settings are left out; its orbs play
 * no part. Without a birth time the natal Moon and the angles are left out. A retrograde loop gives each of its passes,
 * and a planet that turns short of the degree gives none.
 *
 * The part of the interval outside the ephemeris' range is ignored. Simultaneous passes keep chart order. Needs
 * `initEphemeris()` first.
 */
export function skyPasses(chart: Chart, from: number, until: number): SkyPass[] {
	if (!Number.isFinite(from) || !Number.isFinite(until))
		throw new TypeError('The interval must be finite Julian Days');
	if (until < from || until - from > MAX_PASS_DAYS) {
		throw new RangeError(`The interval must run forward for at most ${MAX_PASS_DAYS} days`);
	}
	const first = Math.max(from, SKY_FROM);
	// The range's upper bound itself has no position, so its last minute is left out.
	const end = Math.min(until, SKY_UNTIL - MINUTE);
	if (first >= end) return [];

	const { timeKnown, settings } = chart.input;
	const natalIds: readonly BodyId[] = timeKnown ? [...PLANETS, 'asc', 'mc'] : PLANETS.filter((id) => id !== 'moon');
	const natalLons = new Map(chart.points.map((p) => [p.id, p.lon]));
	const aspects = ASPECT_ANGLES.filter(([type]) => !settings.advanced?.disabled.includes(type));

	const out: SkyPass[] = [];
	for (const moving of TRANSIT_BODIES) {
		const samples = samplesOf(moving, settings.zodiac, first, end);
		const lonAt = (jd: number) => bodyPosition(jd, moving, settings.zodiac).lon;
		for (const natal of natalIds) {
			const natalLon = natalLons.get(natal);
			if (natalLon === undefined) continue;
			for (const [type, angle] of aspects) {
				// A conjunction and an opposition have one degree, the others one on each side.
				const offsets = angle === 0 || angle === 180 ? [angle] : [angle, -angle];
				for (const offset of offsets) {
					for (const jd of crossings(samples, natalLon + offset, lonAt))
						out.push({ jd, moving, natal, type });
				}
			}
		}
	}
	return out.sort((x, y) => x.jd - y.jd);
}
