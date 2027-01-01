/**
 * Midpoints, secondary progressions, solar arcs and solar returns, with no dependencies.
 * Times are Julian days in UTC. `position(jd, i)` returns { lon, speed } in degrees and degrees a day: 0 is the Sun.
 * Every name ends in 9 because the page builder can place this file in a scope shared with other modules.
 */

const YEAR9 = 365.2422;
/** One double step around 180 degrees: the noise in opposite points such as 33.3 and 213.3. */
const OPPOSITE9 = 2 ** -45;
/** Days either side of the estimated return. The Sun's uneven speed moves the return about 4 days at most. */
const MARGIN9 = 10;

/** The same angle from 0 up to 360. Angles already in that range are returned without rounding. */
function normalize9(degrees) {
	const rest = degrees % 360;
	const angle = rest < 0 ? rest + 360 : rest + 0;
	return angle >= 360 ? 0 : angle;
}
/** The same angle from -180 up to 180. */
function signed9(degrees) {
	const angle = normalize9(degrees);
	return angle >= 180 ? angle - 360 : angle;
}

function finite9(value, name) {
	if (!Number.isFinite(value)) throw new RangeError(`${name} must be a finite number`);
	return value;
}

const sun9 = (position, jd) => finite9(position(jd, 0).lon, 'Sun longitude');

/**
 * The midpoint of two longitudes on the shorter arc, from 0 up to 360. The order of the arguments does not matter.
 * Opposite points have two midpoints: the answer is the one 90 degrees after the lower normalized longitude.
 */
export function midpoint9(a, b) {
	const first = normalize9(finite9(a, 'a'));
	const second = normalize9(finite9(b, 'b'));
	const low = Math.min(first, second);
	const gap = Math.max(first, second) - low;
	const middle = low + gap / 2;
	// Only the rounding of the inputs themselves counts as an opposition. Any wider gap takes the shorter arc.
	return gap <= 180 + OPPOSITE9 ? middle : normalize9(middle + 180);
}

/** The secondary progressed Julian day: one day after birth for each 365.2422 days lived. Runs backward before birth. */
export function progressed9(birth, at) {
	finite9(birth, 'birth');
	finite9(at, 'at');
	return birth + (at - birth) / YEAR9;
}

/** The solar arc: progressed Sun minus natal Sun, from 0 up to 360. Before birth it is just under 360. */
export function arc9(birth, at, position) {
	return normalize9(sun9(position, progressed9(birth, at)) - sun9(position, birth));
}

/** The distance between adjacent Julian day values near `jd`: 2 ** -31 days, or 40 microseconds, for modern dates. */
const step9 = (jd) => 2 ** (Math.floor(Math.log2(Math.max(1, Math.abs(jd)))) - 52);

/**
 * The latest time up to and including `at` when the Sun was at its natal longitude.
 * Birth itself counts, so it is the answer for the first year. Before birth, the returns continue backward.
 */
export function return9(birth, at, position) {
	finite9(birth, 'birth');
	finite9(at, 'at');
	const natal = sun9(position, birth);
	// Use half of one representable day step at the local solar speed.
	// A larger fixed tolerance can incorrectly include tomorrow's crossing.
	const early = 0.5 * step9(at) * Math.abs(position(at, 0).speed);
	const elapsed = normalize9(sun9(position, at) - natal);
	if (elapsed === 0 || 360 - elapsed <= early) return at;

	/** Whether the Sun has reached its natal longitude, for times within half a year of a return. */
	const reached = (jd) => signed9(sun9(position, jd) - natal) >= -early;
	const estimate = at - (elapsed / 360) * YEAR9;
	let low = estimate - MARGIN9;
	let high = Math.min(estimate + MARGIN9, at);
	if (reached(low) || !reached(high)) throw new RangeError('No solar return near the expected time');
	// Halve the interval until no Julian day value lies between its ends.
	for (;;) {
		const middle = low + (high - low) / 2;
		if (middle <= low || middle >= high) return high;
		if (reached(middle)) high = middle;
		else low = middle;
	}
}
