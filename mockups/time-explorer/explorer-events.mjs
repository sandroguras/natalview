// Exact planetary transits in the hosted and offline Time Explorer.

const PLANETS = [5, 6, 7, 8, 9];
const ASPECTS = [0, 60, 90, 120, 180];
// Outer-planet stations are months apart, so a two-day interval holds at most one.
const STEP_DAYS = 2;
// About 0.9 seconds.
const TIME_TOLERANCE = 1e-5;
// Degrees. Rejects a sign change caused by a jump in the position data.
const MAX_RESIDUAL = 1e-4;
// Degrees. Above floating-point error in longitudes, far below any real motion.
const LEVEL_TOLERANCE = 1e-11;

/** Signed difference in degrees, from -180 to 180. Exactly 0 when the longitudes are equal. */
function difference(a, b) {
	const d = a - b;
	return d - 360 * Math.round(d / 360);
}

/** Side of a level: -1, 0 or 1. Differences within rounding error count as on the level. */
function sideOf(d) {
	return Math.abs(d) <= LEVEL_TOLERANCE ? 0 : Math.sign(d);
}

/** Narrow a sign change of f between a and b, where fa = f(a) is not zero. */
function bisect(f, a, b, fa) {
	// A subsecond bracket can still straddle the displayed UTC minute. Refine only those cases.
	while (b - a > TIME_TOLERANCE || (b - a > 1e-8 && Math.floor(a * 1440) !== Math.floor(b * 1440))) {
		const mid = (a + b) / 2;
		const value = f(mid);
		if (value === 0) return mid;
		if (value > 0 === fa > 0) a = mid;
		else b = mid;
	}
	return (a + b) / 2;
}

/**
 * Exact aspects between start and end, both inclusive, sorted by time.
 * @param {number} start Julian day
 * @param {number} end Julian day
 * @param {number[]} natal seven natal longitudes with optional AC and MC, or all ten planets
 * @param {(jd: number, planetIndex: number) => { lon: number, speed: number }} position
 * @returns {{ jd: number, planet: number, target: number, angle: number }[]}
 */
export function findEvents(start, end, natal, position, planets = PLANETS, aspects = ASPECTS, step = STEP_DAYS) {
	if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) throw new RangeError('Invalid date range');
	if (![7, 9, 10].includes(natal.length) || !natal.every(Number.isFinite))
		throw new TypeError('Expected seven natal longitudes with optional Ascendant and Midheaven, or ten planets');

	const levels = natal.flatMap((lon, target) =>
		aspects.flatMap((angle) => {
			const sides = angle === 0 || angle === 180 ? [angle] : [angle, -angle];
			return sides.map((offset) => ({ target, angle, lon: lon + offset }));
		})
	);
	// Long views may sample slow planets at most 12 days apart. Split each interval at a detected station.
	const stride = step === 12 && planets.every((i) => PLANETS.includes(i)) ? 12 : STEP_DAYS;
	const steps = Math.ceil((end - start) / stride);
	const events = [];

	for (const planet of planets) {
		const sample = (jd) => {
			const { lon, speed } = position(jd, planet);
			if (!Number.isFinite(lon) || !Number.isFinite(speed)) throw new Error(`No position for planet ${planet}`);
			return { jd, lon, speed };
		};
		const add = (jd, { target, angle, lon }) => {
			// A stationary touch exactly at a boundary has no sign change.
			if (jd === start || jd === end) {
				const delta = 1 / 144;
				if (difference(sample(jd - delta).lon, lon) * difference(sample(jd + delta).lon, lon) >= 0) return;
			}
			events.push({ jd, planet, target, angle });
		};

		let previous = sample(start);
		// Per level: the last side the planet was on, and when it reached the level if it has not left yet.
		const tracks = levels.map((level) => {
			const side = sideOf(difference(previous.lon, level.lon));
			if (side === 0) add(start, level);
			return { level, side, contact: null };
		});

		// Longitude only rises or only falls between a and b, so each level is crossed at most once.
		const scan = (a, b) => {
			for (const track of tracks) {
				const { level } = track;
				const before = difference(a.lon, level.lon);
				const after = difference(b.lon, level.lon);
				const side = sideOf(after);
				if (side === 0) {
					// Wait for the planet to leave: it may turn back without crossing.
					if (sideOf(before) !== 0) track.contact = b.jd;
					continue;
				}
				if (sideOf(before) === 0) {
					if (track.contact !== null && side !== track.side) add(track.contact, level);
				} else if (side !== track.side && Math.abs(before - after) < 180) {
					// A sign change of 180 degrees or more is the far side of the circle, not a crossing.
					const residual = (jd) => difference(sample(jd).lon, level.lon);
					const jd = bisect(residual, a.jd, b.jd, before);
					if (Math.abs(residual(jd)) <= MAX_RESIDUAL) add(jd, level);
				}
				track.side = side;
				track.contact = null;
			}
		};

		for (let i = 1; i <= steps; i++) {
			const next = sample(i === steps ? end : start + ((end - start) * i) / steps);
			if (previous.speed * next.speed < 0) {
				// Split at the station: a planet can cross a level and return within one step.
				const station = sample(bisect((jd) => sample(jd).speed, previous.jd, next.jd, previous.speed));
				scan(previous, station);
				scan(station, next);
			} else scan(previous, next);
			previous = next;
		}
		// Use the same crossing check for contacts at the upper limit.
		for (const { level, contact } of tracks) if (contact !== null) add(contact, level);
	}

	return events.sort((a, b) => a.jd - b.jd || a.planet - b.planet || a.target - b.target || a.angle - b.angle);
}
