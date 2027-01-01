// Closest approaches and synodic events for the offline time explorer. Moments are Julian Days, in whatever time scale
// the supplied ephemeris callback uses. Bodies follow Swiss Ephemeris numbering: Sun 0, Moon 1, Mercury 2 .. Pluto 9.

/** 100 and 10 calendar years, counting the most leap days each can hold. */
const MAX_ENCOUNTER_DAYS = 36525;
const MAX_CYCLE_DAYS = 3653;

/** Closest approaches are refined to about a second. */
const PRECISION = 1e-5;
/**
 * Half-width, in days, of the central difference that gives the range rate: half a minute. Finding where the rate
 * changes sign is far better conditioned than comparing distances, which barely change near a minimum. The distance must
 * also rise this far to either side, so a flat stretch of more than a minute is no minimum. Much smaller offsets would
 * drown the rise (about 1e-11 AU for Mars) in the rounding of the ephemeris.
 */
const RATE_HALF_WIDTH = 0.5 / 1440;

/** Sampling step for longitudes. The Moon gains at most about 31° in two days, so unwrapping is unambiguous. */
const CYCLE_STEP = 2;
/** A step that comes near an aspect is divided into this many parts to look for stations. */
const PARTS = 8;
/** Longitudes this close (degrees) to an exact aspect are on it: a Julian Day itself only resolves the Moon to 1e-8°. */
const ON_ASPECT = 1e-8;
/** A step whose motion disagrees with the reported speeds by more than this (degrees) is a jump in the data. */
const MAX_JUMP = 1;
/**
 * Crossings are refined to the resolution of a Julian Day. Any continuous motion is then within MAX_RESIDUAL (degrees) of
 * the aspect, while a jump across it still leaves a gap.
 */
const CROSSING_PRECISION = 1e-9;
const MAX_RESIDUAL = 3e-8;

function checkRange(start, end, maxDays) {
	if (!Number.isFinite(start) || !Number.isFinite(end)) throw new TypeError('start and end must be Julian Days');
	if (end < start) throw new RangeError('end must not be before start');
	if (end - start > maxDays) throw new RangeError(`range must not exceed ${maxDays} days`);
}

function checkBody(body, first) {
	if (!Number.isInteger(body) || body < first || body > 9) {
		throw new RangeError(`body must be an integer from ${first} to 9`);
	}
}

function finite(value, jd) {
	if (!Number.isFinite(value)) throw new TypeError(`ephemeris returned a non-finite value at JD ${jd}`);
	return value;
}

/** Where f turns from negative to non-negative between a and b. */
function risingRoot(f, a, b, precision) {
	while (b - a > precision) {
		const mid = (a + b) / 2;
		if (mid <= a || mid >= b) break; // No Julian Day left in between.
		if (f(mid) < 0) a = mid;
		else b = mid;
	}
	return (a + b) / 2;
}

/**
 * Strict local minima of a planet's geocentric distance within [start, end], in order. An end of the interval counts
 * only if the distance really turns there. To tell, it evaluates up to two sampling steps (6 or 16 days) outside.
 *
 * @param {number} start
 * @param {number} end at most 100 years after start
 * @param {number} planet 2 (Mercury) to 9 (Pluto)
 * @param {(jd: number, planet: number) => ArrayLike<number>} vector geocentric [x, y, z] in AU
 * @returns {{ jd: number, au: number }[]}
 */
export function encounters(start, end, planet, vector) {
	checkRange(start, end, MAX_ENCOUNTER_DAYS);
	checkBody(planet, 2);

	const distance = (jd) => {
		const r = vector(jd, planet);
		return finite(Math.hypot(r[0], r[1], r[2]), jd);
	};
	const rate = (jd) => distance(jd + RATE_HALF_WIDTH) - distance(jd - RATE_HALF_WIDTH);

	const step = planet <= 4 ? 3 : 8;
	const cells = Math.ceil((end - start) / step);
	const out = [];
	let before = distance(start - step);
	let here = distance(start);
	// One sample past each end, so that a minimum next to a boundary is bracketed too.
	for (let k = 0; k <= cells; k++) {
		const jd = start + k * step;
		const after = distance(jd + step);
		if (before > here && here <= after && rate(jd - step) < 0 && rate(jd + step) > 0) {
			const found = risingRoot(rate, jd - step, jd + step, PRECISION);
			const au = distance(found);
			// Test the shape closer to the vertex too, independently of the rate stencil.
			const strict = [RATE_HALF_WIDTH, 8 / 86400].every(
				(dt) => distance(found - dt) > au && distance(found + dt) > au
			);
			if (strict && found >= start - PRECISION && found <= end + PRECISION) {
				out.push({ jd: Math.min(end, Math.max(start, found)), au });
			}
		}
		before = here;
		here = after;
	}
	return out;
}

/** Signed angle in [-180, 180). */
const wrap180 = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
const snap = (x) => (Math.abs(x) <= ON_ASPECT ? 0 : x);

/**
 * Exact conjunctions (angle 0) and oppositions (angle 180) in ecliptic longitude of bodies i and j within [start, end],
 * in order, with every pass of a retrograde loop. A pair that only touches the aspect at its station counts once.
 * Never evaluates outside the interval.
 *
 * @param {number} start
 * @param {number} end at most 10 years after start
 * @param {number} i 0 (Sun) to 9 (Pluto)
 * @param {number} j 0 (Sun) to 9 (Pluto), other than i
 * @param {(jd: number, body: number) => { lon: number, speed: number }} position degrees and degrees per day
 * @returns {{ jd: number, angle: 0 | 180 }[]}
 */
export function cycles(start, end, i, j, position) {
	checkRange(start, end, MAX_CYCLE_DAYS);
	checkBody(i, 0);
	checkBody(j, 0);
	if (i === j) throw new RangeError('a cycle needs two different bodies');

	/** The relative longitude and its speed. */
	const at = (jd) => {
		const p = position(jd, i);
		const q = position(jd, j);
		return { jd, lon: finite(p.lon - q.lon, jd), speed: finite(p.speed - q.speed, jd) };
	};
	const out = [];

	/** Whether the step from a to b is free of large jumps and comes close enough to an aspect to reach it. */
	const worthScanning = (a, b) => {
		const moved = wrap180(b.lon - a.lon);
		if (Math.abs(moved - ((a.speed + b.speed) / 2) * (b.jd - a.jd)) > MAX_JUMP) return false;
		return [0, 180].some((angle) => {
			const from = wrap180(a.lon - angle);
			return Math.min(from, from + moved) <= MAX_JUMP && Math.max(from, from + moved) >= -MAX_JUMP;
		});
	};

	/**
	 * A moment between p and r where the pair moves against its direction at q, if there is one. All three move the same
	 * way, so this looks for the slowest moment between them.
	 */
	const reversal = (p, q, r) => {
		const direction = Math.sign(q.speed);
		const speeds = [p, q, r].map((s) => direction * s.speed);
		const slowest = Math.min(...speeds);
		// A smooth dip between samples is far shallower than their spread, so a fast pair needs no search.
		if (slowest <= 0 || slowest >= Math.max(...speeds) - slowest) return null;
		let from = p.jd;
		let to = r.jd;
		while (to - from > PRECISION) {
			const left = at(from + (to - from) / 3);
			const right = at(to - (to - from) / 3);
			if (direction * left.speed < 0) return left;
			if (direction * right.speed < 0) return right;
			if (direction * left.speed < direction * right.speed) to = right.jd;
			else from = left.jd;
		}
		return null;
	};

	/** Samples from a to b, including every station, so that the pair moves one way only between neighbours. */
	const split = (a, b) => {
		const samples = [a];
		for (let n = 1; n < PARTS; n++) samples.push(at(a.jd + ((b.jd - a.jd) * n) / PARTS));
		samples.push(b);
		const reversals = [];
		// A stationary sample can mask another turn before the adjacent sample.
		// Probe the open intervals on each side before bracketing reversals.
		for (const sample of samples) {
			if (sample.speed !== 0) continue;
			for (const t of [sample.jd - PRECISION, sample.jd + PRECISION]) {
				if (t > a.jd && t < b.jd) reversals.push(at(t));
			}
		}
		for (let n = 1; n < PARTS; n++) {
			const found = reversal(samples[n - 1], samples[n], samples[n + 1]);
			if (found) reversals.push(found);
		}
		const known = [...samples, ...reversals].sort((p, q) => p.jd - q.jd);
		return known.flatMap((next, n) => {
			if (n === 0 || known[n - 1].speed * next.speed >= 0) return [next];
			const direction = Math.sign(next.speed);
			return [at(risingRoot((t) => direction * at(t).speed, known[n - 1].jd, next.jd, PRECISION)), next];
		});
	};

	/** Events in (a, b], where the pair moves one way only. Leaving out a keeps an event on a shared edge single. */
	const scan = (a, b) => {
		// Unwrapped motion: it runs smoothly through 0°/360°, so the wrap can never look like a crossing.
		const moved = wrap180(b.lon - a.lon);
		for (const angle of [0, 180]) {
			const from = wrap180(a.lon - angle);
			const first = snap(from);
			const last = snap(from + moved);
			if (first === 0) continue;
			if (last === 0) {
				out.push({ jd: b.jd, angle });
			} else if (first < 0 !== last < 0) {
				const direction = Math.sign(moved);
				const ahead = (t) => direction * (from + wrap180(at(t).lon - a.lon));
				const jd = risingRoot(ahead, a.jd, b.jd, CROSSING_PRECISION);
				// A small jump in the data can change the sign without ever reaching the aspect.
				if (Math.abs(wrap180(at(jd).lon - angle)) <= MAX_RESIDUAL) out.push({ jd, angle });
			}
		}
	};

	let a = at(start);
	for (const angle of [0, 180]) {
		if (snap(wrap180(a.lon - angle)) === 0) out.push({ jd: start, angle });
	}
	const cells = Math.ceil((end - start) / CYCLE_STEP);
	for (let k = 1; k <= cells; k++) {
		const b = at(Math.min(end, start + k * CYCLE_STEP));
		if (worthScanning(a, b)) {
			const samples = split(a, b);
			for (let n = 1; n < samples.length; n++) scan(samples[n - 1], samples[n]);
		}
		a = b;
	}
	return out;
}
