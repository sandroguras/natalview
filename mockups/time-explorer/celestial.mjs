/**
 * Moon phases, solar returns and eclipse contacts, with no dependencies.
 * Times are Julian days in UTC. `position(jd, i)` returns tropical { lon, speed } in degrees: 0 is the Sun, 1 the Moon.
 */

/** Rounding noise in an elongation, in degrees. Only keeps a phase exactly on `end` from being missed. */
const ROUNDING = 1e-12;
const ORB_TOLERANCE = 1e-9;
const PHASE_STEP = 1;
const RETURN_STEP = 5;

const normalize = (degrees) => ((degrees % 360) + 360) % 360;
/** The same angle from -180 up to 180. Adds nothing to small angles, so their sign is never rounded away. */
function signed(degrees) {
	const angle = degrees % 360;
	if (angle >= 180) return angle - 360;
	return angle < -180 ? angle + 360 : angle;
}

function requireFinite(value, name) {
	if (!Number.isFinite(value)) throw new RangeError(`${name} must be a finite number`);
	return value;
}

const longitude = (position, jd, body) => requireFinite(position(jd, body).lon, 'position longitude');

/**
 * The first Julian day value at which a rising angle has reached the target.
 * The bracket must span less than 180 degrees.
 */
function findCrossing(low, high, angleAt, target) {
	for (;;) {
		const middle = low + (high - low) / 2;
		if (middle <= low || middle >= high) return high;
		if (signed(angleAt(middle) - target) < 0) low = middle;
		else high = middle;
	}
}

/** New moon (0), quarters (90, 270) and full moon (180) from start to end, both included. */
export function phases(start, end, position) {
	requireFinite(start, 'start');
	requireFinite(end, 'end');
	if (end < start || end - start > 400) throw new RangeError('The interval must be 0 to 400 days');

	const elongation = (jd) => longitude(position, jd, 1) - longitude(position, jd, 0);
	const found = [];
	let low = start;
	const initial = elongation(start);
	const quarter = Math.floor(initial / 90);
	if (initial === quarter * 90) found.push({ jd: start, angle: normalize(initial) });
	let target = normalize((quarter + 1) * 90);
	while (low < end) {
		const high = Math.min(low + PHASE_STEP, end);
		// The Moon gains far less than 90 degrees in a step, so there is at most one phase in each.
		if (signed(elongation(high) - target) >= -ROUNDING) {
			const jd = findCrossing(low, high, elongation, target);
			found.push({ jd, angle: target });
			target = (target + 90) % 360;
		}
		low = high;
	}
	return found;
}

/** The next time the Sun reaches the natal longitude, strictly after `after`. */
export function solarReturn(after, natalLongitude, position) {
	requireFinite(after, 'after');
	requireFinite(natalLongitude, 'natalLongitude');

	const sun = (jd) => longitude(position, jd, 0);
	/** Degrees past the natal longitude, negative before it. */
	const past = (jd) => signed(sun(jd) - natalLongitude);
	const last = after + 370;
	let low = after;
	let before = past(low);
	while (low < last) {
		const high = Math.min(low + RETURN_STEP, last);
		const now = past(high);
		// A return exactly at `after` starts at 0, not below it, so it is not found again.
		if (before < 0 && now >= 0) return findCrossing(low, high, sun, natalLongitude);
		low = high;
		before = now;
	}
	throw new RangeError('No solar return within 370 days');
}

/**
 * Conjunctions (0), squares (90) and oppositions (180) to an eclipse, closest first.
 * `target` is the index in `natal`. Missing (non-finite) natal longitudes are skipped.
 */
export function eclipseContacts(lon, natal, orb = 3) {
	requireFinite(lon, 'lon');
	if (requireFinite(orb, 'orb') < 0) throw new RangeError('orb must not be negative');

	const contacts = [];
	natal.forEach((natalLongitude, target) => {
		if (!Number.isFinite(natalLongitude)) return;
		const separation = Math.abs(signed(natalLongitude - lon));
		for (const angle of [0, 90, 180]) {
			const distance = Math.abs(separation - angle);
			if (distance <= orb + ORB_TOLERANCE) contacts.push({ target, angle, orb: distance });
		}
	});
	return contacts.sort((a, b) => a.orb - b.orb);
}
