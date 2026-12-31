import { MINUTE, SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import { monthStart } from '$lib/astro/profectionCursor';
import { solarEvents, type SolarEvent } from '$lib/astro/localSky';

const sequence = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'] as const;
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// Match monthStart's six-millisecond tolerance for a boundary exactly on a UTC minute.
const tolerance = MINUTE * 1e-4;

/** Cache the surrounding sunrises by UTC day while the minute cursor moves. */
export function surroundingSun(utcDay: number, lat: number, lon: number) {
	return solarEvents(Math.max(SKY_FROM, utcDay - 1.5), Math.min(SKY_UNTIL - MINUTE, utcDay + 2.5), lat, lon);
}

/** A planetary day starts at sunrise in the observer's civil time zone, even if the clock displays UTC. */
export function planetaryHours(events: SolarEvent[], moment: number, placeZone: string) {
	const probe = moment + tolerance;
	const index = events.findLastIndex((e) => e.rising && e.jd <= probe);
	if (index < 0) return null;
	const [rise, set, next] = events.slice(index, index + 3);
	if (
		!set ||
		!next ||
		set.rising ||
		!next.rising ||
		!(rise.jd < set.jd && set.jd < next.jd && probe < next.jd && next.jd - rise.jd < 1.5)
	)
		return null;
	const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: placeZone }).format(
		(rise.jd - 2440587.5) * 86400000
	);
	const startIndex = 3 + weekdays.indexOf(weekday) * 24;
	const hours = Array.from({ length: 24 }, (_, i) => {
		const [from, to] = i < 12 ? [rise.jd, set.jd] : [set.jd, next.jd];
		const at = (n: number) => (n === 12 ? to : from + ((to - from) * n) / 12);
		return { start: at(i % 12), end: at((i % 12) + 1), planet: sequence[(startIndex + i) % 7], number: i + 1 };
	});
	const current = hours.find((h) => probe >= h.start && probe < h.end);
	return current ? { hours, current } : null;
}

/** Very short polar twilight hours can contain no whole minute on the shared clock. */
export function hourTarget(hour: { start: number; end: number }, first: number, last: number) {
	const target = Math.max(first, monthStart(hour.start));
	return target + tolerance >= hour.start && target + tolerance < hour.end && target <= last && target < SKY_UNTIL
		? target
		: null;
}
