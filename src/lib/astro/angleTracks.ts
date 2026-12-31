// The signs of the Ascendant and Midheaven minute by minute, at a chart's place, in its zodiac and house system.
// Calculated on the device: nothing here is sent or logged.
import { houseData } from './ephemeris';
import { monthStart } from './profectionCursor';
import type { Chart } from './types';

export type Angle = 'asc' | 'mc';

export interface Band {
	/** UTC Julian day of the first minute. */
	start: number;
	/** UTC Julian day of the minute after the last one. */
	end: number;
	/** 0 = Aries … 11 = Pisces */
	sign: number;
}

export interface AngleTracks {
	/** Consecutive bands covering [start, end), cut at both ends. */
	bands(start: number, end: number): Record<Angle, Band[]>;
	signAt(moment: number, angle: Angle): number;
	/**
	 * The nearest minute strictly after (1) or before (-1) the moment at which the angle enters a sign, from min to max
	 * inclusive and at most 24 hours away. Going back from inside a band gives the start of that band.
	 */
	ingress(moment: number, angle: Angle, direction: -1 | 1, min: number, max: number): number | null;
}

const MINUTES_PER_DAY = 1440;
const CHUNK_MINUTES = 360;
/** Eight days: a 48-hour view with a 24-hour ingress search on both sides fits with room to spare. */
const MAX_CHUNKS = 32;
const UNKNOWN = -1;
const RAD = Math.PI / 180;
/** Degrees. Above any obliquity in the ephemeris' range, so the speed limits below err on the safe side. */
const MAX_OBLIQUITY = 24.3;
/** Degrees the sky turns in a minute, rounded up. */
const SKY_SPEED = 361 / MINUTES_PER_DAY;

/** The sign in each minute of a chunk, or UNKNOWN. */
type Chunk = Record<Angle, Int8Array>;

const minuteOf = (jd: number) => Math.round(jd * MINUTES_PER_DAY);
/** The same number the rest of the app uses for this minute. */
const jdOf = (minute: number) => monthStart(minute / MINUTES_PER_DAY);

/**
 * Upper limits on the speed of the angles, in degrees a minute. With obliquity ε and latitude φ the Midheaven turns at
 * most 1 / cos ε times as fast as the sky, and the Ascendant 1 / (cos ε − |tan φ| sin ε) times. Both only move forward
 * while that divisor is positive. From about the polar circle on it is not: the Ascendant can run backwards or jump
 * to the other side, in some house systems with the Midheaven, so there is no limit to rely on.
 */
function speedLimits(lat: number): Record<Angle, number> {
	const cos = Math.cos(MAX_OBLIQUITY * RAD);
	const divisor = cos - Math.abs(Math.tan(lat * RAD)) * Math.sin(MAX_OBLIQUITY * RAD);
	if (divisor <= 0) return { asc: Infinity, mc: Infinity };
	return { asc: SKY_SPEED / divisor, mc: SKY_SPEED / cos };
}

/**
 * Tracks for one chart. Every answer equals a direct calculation of each whole minute, but a calculation also settles
 * the neighbouring minutes in which the angle cannot reach another sign. Near the poles every minute is calculated.
 * Each instance keeps its last few days, so moving the view a little costs only the minutes that come into it. Needs
 * `initEphemeris()` first.
 */
export function createAngleTracks(chart: Chart): AngleTracks {
	const { lat, lon } = chart.input;
	const { houseSystem, zodiac } = chart.input.settings;
	if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon)) {
		throw new RangeError('The chart needs valid coordinates');
	}
	const limits = speedLimits(lat);
	/** Least recently used first. */
	const chunks = new Map<number, Chunk>();
	let currentId = NaN;
	let current: Chunk | undefined;

	function chunkAt(minute: number): Chunk {
		const id = Math.floor(minute / CHUNK_MINUTES);
		if (current && id === currentId) return current;
		const chunk = chunks.get(id) ?? {
			asc: new Int8Array(CHUNK_MINUTES).fill(UNKNOWN),
			mc: new Int8Array(CHUNK_MINUTES).fill(UNKNOWN)
		};
		chunks.delete(id);
		chunks.set(id, chunk);
		if (chunks.size > MAX_CHUNKS) {
			for (const oldest of chunks.keys()) {
				chunks.delete(oldest);
				break;
			}
		}
		currentId = id;
		current = chunk;
		return chunk;
	}

	/** Writes the sign at the offset and in every minute around it that the speed limit settles. */
	function settle(signs: Int8Array, offset: number, degrees: number, limit: number) {
		const into = degrees % 30;
		const before = Math.floor(into / limit);
		const after = Math.floor((30 - into) / limit);
		signs.fill(Math.floor(degrees / 30) % 12, Math.max(0, offset - before), offset + after + 1);
	}

	function signIn(minute: number, angle: Angle): number {
		const chunk = chunkAt(minute);
		const offset = minute - currentId * CHUNK_MINUTES;
		if (chunk[angle][offset] === UNKNOWN) {
			const { asc, mc } = houseData(jdOf(minute), lat, lon, houseSystem, zodiac);
			settle(chunk.asc, offset, asc, limits.asc);
			settle(chunk.mc, offset, mc, limits.mc);
		}
		return chunk[angle][offset];
	}

	function bandsOf(first: number, until: number, angle: Angle): Band[] {
		const found: Band[] = [];
		if (until <= first) return found;
		let from = first;
		let sign = signIn(first, angle);
		for (let minute = first + 1; minute < until; minute++) {
			const next = signIn(minute, angle);
			if (next === sign) continue;
			found.push({ start: jdOf(from), end: jdOf(minute), sign });
			from = minute;
			sign = next;
		}
		found.push({ start: jdOf(from), end: jdOf(until), sign });
		return found;
	}

	return {
		bands(start, end) {
			if (!Number.isFinite(start) || !Number.isFinite(end))
				throw new TypeError('Bands need finite start and end');
			const first = minuteOf(start);
			const until = minuteOf(end);
			return { asc: bandsOf(first, until, 'asc'), mc: bandsOf(first, until, 'mc') };
		},
		signAt(moment, angle) {
			if (!Number.isFinite(moment)) throw new TypeError('The moment must be finite');
			return signIn(minuteOf(moment), angle);
		},
		ingress(moment, angle, direction, min, max) {
			if (!Number.isFinite(moment)) throw new TypeError('The moment must be finite');
			const from = minuteOf(moment);
			const enters = (minute: number) => signIn(minute, angle) !== signIn(minute - 1, angle);
			if (direction === 1) {
				const last = Math.min(from + MINUTES_PER_DAY, minuteOf(max));
				for (let minute = Math.max(from + 1, minuteOf(min)); minute <= last; minute++) {
					if (enters(minute)) return jdOf(minute);
				}
			} else {
				const first = Math.max(from - MINUTES_PER_DAY, minuteOf(min));
				for (let minute = Math.min(from - 1, minuteOf(max)); minute >= first; minute--) {
					if (enters(minute)) return jdOf(minute);
				}
			}
			return null;
		}
	};
}
