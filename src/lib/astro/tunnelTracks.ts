// The longitudes of the ten planets through a stretch of time, in a chart's zodiac.
// Calculated on the device: nothing here is sent or logged.
import { SKY_FROM, SKY_UNTIL } from './electionMinutes';
import { PLANETS } from './electionTypes';
import { bodyPosition } from './ephemeris';
import type { Chart } from './types';

export interface TunnelSample {
	/** UTC Julian day. */
	jd: number;
	/** Degrees from 0 up to 360, Sun through Pluto. They wrap at 0° Aries. */
	longitudes: readonly number[];
}

const MAX_DAYS = 366;
/** Must stay above MAX_DAYS, or one long view would push out its own samples. */
const MAX_CACHED = 2 * MAX_DAYS;

/**
 * Samples for one chart: the moment itself, every whole Julian day (noon UTC) after it, and the moment `days` later. A
 * view that reaches SKY_UNTIL stops at the last whole day before it; one that starts outside the ephemeris' range is
 * empty. Each instance keeps its recent whole days, so playback costs only the two ends and the days that come into
 * view. Needs `initEphemeris()` first.
 */
export function createTunnelTracks(chart: Chart): (moment: number, days: number) => readonly TunnelSample[] {
	const { zodiac } = chart.input.settings;
	/** By Julian day, least recently used first. */
	const cache = new Map<number, TunnelSample>();

	function calculate(jd: number): TunnelSample {
		const longitudes = PLANETS.map((body) => {
			const { lon } = bodyPosition(jd, body, zodiac);
			if (!Number.isFinite(lon)) throw new Error(`The ephemeris gave no position for ${body}`);
			return lon;
		});
		// Samples are shared between views, so nobody may change them.
		return Object.freeze({ jd, longitudes: Object.freeze(longitudes) });
	}

	function wholeDay(jd: number): TunnelSample {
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

	const sampleAt = (jd: number) => (Number.isInteger(jd) ? wholeDay(jd) : calculate(jd));

	return (moment, days) => {
		if (!Number.isFinite(moment) || !Number.isFinite(days)) {
			throw new TypeError('The moment and the number of days must be finite');
		}
		if (days <= 0 || days > MAX_DAYS) {
			throw new RangeError(`The number of days must be above 0 and at most ${MAX_DAYS}`);
		}
		if (moment < SKY_FROM || moment >= SKY_UNTIL) return [];

		const end = moment + days;
		const until = Math.min(end, SKY_UNTIL);
		const samples = [sampleAt(moment)];
		for (let jd = Math.floor(moment) + 1; jd < until; jd++) samples.push(wholeDay(jd));
		if (end > moment && end < SKY_UNTIL) samples.push(sampleAt(end));
		return samples;
	};
}
