// When a slow transit planet entered its current natal house and when it leaves it.

/** How far to look each way, in days. */
const RANGE = 30000;
/** Crossings are narrowed to one minute. */
const PRECISION = 1 / 1440;
/** Stations close to a cusp are narrowed to about a second, so that a very short slip over it is still seen. */
const STATION = 1e-5;
/** Degrees past a cusp that count as crossing it: more than rounding, so a planet that only touches it stays inside. */
const EDGE = 1e-11;
/**
 * Per planet (5 Jupiter to 9 Pluto): `max` is a speed in degrees a day it never exceeds, so a jump of distance / max
 * cannot reach a cusp. `step` in days is well under its retrograde period, so a step holds one station at most.
 */
const MOTION = {
	5: { max: 0.26, step: 50 },
	6: { max: 0.15, step: 60 },
	7: { max: 0.075, step: 70 },
	8: { max: 0.045, step: 75 },
	9: { max: 0.05, step: 75 }
};

const norm360 = (d) => ((d % 360) + 360) % 360;
const width = (cusps, h) => norm360(cusps[(h % 12) + 1] - cusps[h]);

function houseOf(lon, cusps) {
	for (let h = 1; h <= 12; h++) if (norm360(lon - cusps[h]) < width(cusps, h)) return h;
	return 1;
}

/** The first cusp crossing away from jd in direction dir (1 or -1), or null. */
function crossing(jd, dir, i, cusps, position, house, here) {
	const { max, step } = MOTION[i];
	const size = width(cusps, house);
	const at = (days) => position(jd + dir * days, i);
	/** Degrees past the house's own cusp. Rounding just below that cusp stays near 0 instead of wrapping to 360. */
	const offset = (p) => {
		const x = norm360(p.lon - cusps[house]);
		return x >= 360 - EDGE ? x - 360 : x;
	};
	const outside = (p) => offset(p) > size + EDGE;

	/** Narrows a crossing: inside at `a`, outside at `b` (position `pb`), one crossing between. */
	const refine = (a, b, pb) => {
		while (b - a > PRECISION) {
			const mid = (a + b) / 2;
			const p = at(mid);
			if (outside(p)) {
				b = mid;
				pb = p;
			} else a = mid;
		}
		const x = offset(pb);
		return { jd: jd + (dir * (a + b)) / 2, house: houseOf(pb.lon, cusps), upper: x - size < 360 - x };
	};

	let a = 0;
	let pa = here;
	while (a < RANGE) {
		const x = offset(pa);
		const safe = Math.min(x, size - x) / max;
		const b = Math.min(a + Math.max(safe, step), RANGE);
		const pb = at(b);

		if (safe <= step && pa.speed < 0 !== pb.speed < 0) {
			// A station lies between: the planet may slip over the cusp and back. Close in on it from the near side.
			let lo = a;
			let hi = b;
			let p = pa;
			while (hi - lo > STATION) {
				const room = p.speed * dir > 0 ? size - offset(p) : offset(p);
				// Even at top speed it can't reach the cusp before turning. It may still speed up, so use max.
				if (max * (hi - lo) < room) break;
				const mid = (lo + hi) / 2;
				const q = at(mid);
				if (q.speed < 0 !== pa.speed < 0) hi = mid;
				else if (outside(q)) return refine(lo, mid, q);
				else {
					lo = mid;
					p = q;
				}
			}
			a = lo;
		}
		if (outside(pb)) return refine(a, b, pb);
		// The interval is closed. Check the direction at an endpoint before accepting a boundary hit.
		if (b === RANGE) {
			const x = offset(pb),
				v = dir * pb.speed;
			if ((Math.abs(x) <= EDGE && v < 0) || (Math.abs(x - size) <= EDGE && v > 0))
				return { jd: jd + dir * b, house: v > 0 ? (house % 12) + 1 : ((house + 10) % 12) + 1, upper: v > 0 };
		}
		a = b;
		pa = pb;
	}
	return null;
}

/**
 * The passage of transit planet i (5 Jupiter to 9 Pluto) through the natal house it is in at jd.
 * `cusps` is 1-based (length 13); `position(jd, i)` returns { lon, speed } in degrees and degrees a day.
 * `previous` and `next` are the houses it came from and goes to, retrograde motion included. `reentry` is true when it
 * came in retrograde, over the house's far cusp. A crossing beyond 30000 days gives null for its time and house.
 */
export function passage(jd, i, cusps, position) {
	if (!MOTION[i]) throw new RangeError('passage: planet index must be 5 to 9');
	const here = position(jd, i);
	let house = houseOf(here.lon, cusps);
	// For a stationary touch, use the house occupied immediately before and after.
	if (Math.abs(here.speed) < 1e-10 && Math.abs(here.lon - cusps[house]) < EDGE) {
		const before = houseOf(position(jd - 0.001, i).lon, cusps);
		if (before === houseOf(position(jd + 0.001, i).lon, cusps)) house = before;
	}
	const from = crossing(jd, -1, i, cusps, position, house, here);
	const to = crossing(jd, 1, i, cusps, position, house, here);
	return {
		house,
		start: from ? from.jd : null,
		end: to ? to.jd : null,
		next: to ? to.house : null,
		previous: from ? from.house : null,
		reentry: from ? from.upper : false
	};
}
