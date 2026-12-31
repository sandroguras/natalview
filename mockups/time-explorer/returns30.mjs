// returns30.mjs
// Per body 0..6: grid step (days), search span (days), and how close to the target (degrees)
// a sample must be before a station inside its cell is checked. Each step is shorter than the
// body's retrograde phase, so a cell holds at most one station. Spans exceed the longest gap.
const PLAN = [
	{ step: 10, span: 380, reach: 0 }, // Sun
	{ step: 4, span: 32, reach: 0 }, // Moon
	{ step: 8, span: 500, reach: 18 }, // Mercury
	{ step: 10, span: 600, reach: 13 }, // Venus
	{ step: 16, span: 1100, reach: 13 }, // Mars
	{ step: 30, span: 4900, reach: 8 }, // Jupiter
	{ step: 30, span: 11500, reach: 5 } // Saturn
];
const SAME = 5e-8; // days (about 4 ms): roots this close to jd count as "now"
const TOUCH = 1e-10; // degrees: a station this close to the target is one exact contact
const H = 0.01; // days: half-width of the central difference used for direction of motion

const wrap = (x) => ((((x + 180) % 360) + 360) % 360) - 180;

function halve(lo, hi, isLeft) {
	for (let i = 0; i < 60; i++) {
		const mid = (lo + hi) / 2;
		if (mid <= lo || mid >= hi) break;
		if (isLeft(mid)) lo = mid;
		else hi = mid;
	}
	return [lo, hi];
}

/**
 * Nearest time when the body is exactly at the target longitude, or null.
 * direction -1: latest at or before jd. direction +1: first strictly after jd.
 * Next: return30(r, ..., 1). Back: return30(r - 1e-6, ..., -1).
 */
export function return30(jd, body, target, position, direction) {
	const plan = Number.isInteger(body) ? PLAN[body] : undefined;
	if (!plan || !Number.isFinite(jd) || !Number.isFinite(target)) return null;
	if (direction !== 1 && direction !== -1) return null;
	const { step, span, reach } = plan;
	let bad = false;
	const lon = (t) => {
		const value = position(t, body)?.lon;
		if (Number.isFinite(value)) return value;
		bad = true;
		return NaN;
	};
	const gap = (t) => wrap(lon(t) - target);
	const motion = (t) => wrap(lon(t + H) - lon(t - H));

	const cross = (a, b, startsAbove) => {
		const [lo, hi] = halve(a, b, (t) => gap(t) >= 0 === startsAbove);
		return Math.abs(gap(lo)) <= Math.abs(gap(hi)) ? lo : hi;
	};
	const rootsIn = (a, b, ga, gb) => {
		const above = ga >= 0;
		// A jump near 360 degrees is the wrap at the antipode, not a crossing.
		if (above !== gb >= 0) return Math.abs(ga - gb) < 180 ? [cross(a, b, above)] : [];
		if (Math.min(Math.abs(ga), Math.abs(gb)) >= reach) return [];
		// Same side at both ends: only a station pointing at the target can hide contacts.
		const side = above ? 1 : -1;
		if (!(side * motion(a) < 0 && side * motion(b) >= 0)) return [];
		const [station] = halve(a, b, (t) => side * motion(t) < 0);
		const gs = gap(station);
		if (Math.abs(gs) <= TOUCH) return [station];
		if (gs >= 0 === above) return [];
		return [cross(a, station, above), cross(station, b, !above)];
	};

	// The grid is fixed in absolute time, so every jd finds identical roots and navigation is stable.
	const limit = jd + SAME;
	let k = Math.floor(limit / step);
	let ga = gap(k * step);
	let gb = gap((k + 1) * step);
	for (let cells = Math.ceil(span / step) + 1; cells > 0; cells--) {
		if (bad) return null;
		const roots = rootsIn(k * step, (k + 1) * step, ga, gb);
		if (bad) return null;
		const found = direction === 1 ? roots.find((t) => t > limit) : roots.filter((t) => t <= limit).at(-1);
		if (found !== undefined) return direction === 1 ? found : Math.min(found, jd);
		k += direction;
		if (direction === 1) [ga, gb] = [gb, gap((k + 1) * step)];
		else [ga, gb] = [gap(k * step), ga];
	}
	return null;
}
