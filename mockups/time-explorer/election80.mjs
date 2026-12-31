// election80.mjs
// Pure combined electional search. Each condition is a set of arcs on a moving angle (or the
// sign of a speed). Conditions run one after another inside the surviving intervals, so an
// overlap can be as narrow as the edge precision (about 0.1 s) without being missed.

// Conservative bounds on geocentric longitude acceleration, degrees per day squared.
const ACCELERATION = [0.002, 0.8, 0.5, 0.1, 0.04, 0.01, 0.005, 0.003, 0.002, 0.002];
const ANGLES = [0, 60, 90, 120, 180];
const MAX_DAYS = 366;
const MAX_STEP = 4;
const EDGE = 1e-6; // days, about 0.09 s
const TOLERANCE = 1e-10; // degrees, absorbs rounding on an exact boundary
const PAD = 1e-9; // degrees
const FLAT = 1e-6; // degrees, spread below which a cell is settled by probing its extremum
const MIN_ANGLE_CELL = 1e-4; // days
const MIN_MOTION_CELL = 0.01; // days
const SLICE = 15; // ms

const norm = (x) => ((x % 360) + 360) % 360;
const wrap = (x) => norm(x + 180) - 180;

function check(ok, message) {
	if (!ok) throw new TypeError(message);
}

function read(t, id, position) {
	const p = position(t, id);
	check(p && Number.isFinite(p.lon) && Number.isFinite(p.speed), `Invalid position for body ${id}`);
	return p;
}

function compileOne(c) {
	check(c && typeof c === 'object', 'Invalid condition');
	const isBody = (id) => Number.isInteger(id) && id >= 0 && id <= 9;
	if (c.kind !== 'phase') check(isBody(c.body), 'Invalid body');
	const single = (t, position) => {
		const p = read(t, c.body, position);
		return { x: p.lon, r: p.speed };
	};
	const pair = (a, b) => (t, position) => {
		const p = read(t, a, position);
		const q = read(t, b, position);
		return { x: p.lon - q.lon, r: p.speed - q.speed };
	};
	switch (c.kind) {
		case 'sign': {
			check(Number.isInteger(c.sign) && c.sign >= 0 && c.sign <= 11, 'Invalid sign');
			const from = c.sign * 30;
			return {
				acc: ACCELERATION[c.body],
				get: single,
				edges: [from, from + 30],
				on: (x) => norm(x - from + TOLERANCE) < 30
			};
		}
		case 'aspect': {
			check(isBody(c.other) && c.other !== c.body, 'Invalid other body');
			check(ANGLES.includes(c.angle), 'Invalid aspect angle');
			check(Number.isFinite(c.orb) && c.orb >= 0.1 && c.orb <= 10, 'Invalid orb');
			const centres = c.angle % 180 === 0 ? [c.angle] : [c.angle, -c.angle];
			return {
				acc: ACCELERATION[c.body] + ACCELERATION[c.other],
				get: pair(c.body, c.other),
				edges: centres.flatMap((centre) => [centre - c.orb, centre + c.orb]),
				on: (x) => Math.abs(Math.abs(wrap(x)) - c.angle) <= c.orb + TOLERANCE
			};
		}
		case 'phase':
			check(typeof c.waxing === 'boolean', 'Invalid phase');
			return {
				acc: ACCELERATION[0] + ACCELERATION[1],
				get: pair(1, 0),
				edges: [0, 180],
				on: (x) => norm(x + TOLERANCE) < 180 === c.waxing
			};
		case 'motion':
			check(typeof c.retro === 'boolean', 'Invalid motion');
			return {
				acc: ACCELERATION[c.body],
				get: (t, position) => ({ x: read(t, c.body, position).speed, r: 0 }),
				edges: null,
				on: (x) => x < -1e-12 === c.retro
			};
		default:
			throw new TypeError('Unknown condition kind');
	}
}

function compile(conditions, position) {
	check(typeof position === 'function', 'position must be a function');
	check(
		Array.isArray(conditions) && conditions.length >= 1 && conditions.length <= 8,
		'Between 1 and 8 conditions are required'
	);
	return Array.from(conditions, compileOne);
}

/** Do all conditions hold at this instant? */
export function matches80(t, conditions, position) {
	check(Number.isFinite(t), 'Invalid time');
	return compile(conditions, position).every((c) => c.on(c.get(t, position).x));
}

/** Number of condition boundaries inside an unwrapped angular range. */
function crossings(edges, lo, hi) {
	let n = 0;
	for (const e of edges) {
		n += Math.max(0, Math.floor((hi + PAD - e) / 360) - Math.ceil((lo - PAD - e) / 360) + 1);
	}
	return n;
}

/** "steady": at most one change, "split": undecided, "probe": too flat or small to split. */
function classify(c, p, q) {
	const h = q.t - p.t;
	if (!c.edges) {
		const acc = Math.max(c.acc, (2 * Math.abs(q.x - p.x)) / h);
		if (Math.abs(p.x + q.x) > acc * h) return 'steady';
		return h <= MIN_MOTION_CELL ? 'probe' : 'split';
	}
	const mean = (p.r + q.r) / 2;
	const expected = p.x + mean * h;
	const miss = wrap(q.x - expected);
	const end = expected + miss;
	// Samples that contradict the bound raise it for this cell.
	const acc = Math.max(c.acc, (2 * Math.abs(q.r - p.r)) / h, (8 * Math.abs(miss)) / (h * h));
	const small = h <= MIN_ANGLE_CELL;
	if (Math.abs(mean) > (acc * h) / 2 + PAD) {
		// The angle is monotonic here, so the end values give the exact range.
		if (crossings(c.edges, Math.min(p.x, end), Math.max(p.x, end)) <= 1) return 'steady';
		return small ? 'probe' : 'split';
	}
	// Taylor range: the left half from p, the right half from q.
	const s = h / 2;
	const bulge = (acc * s * s) / 2;
	const lo = Math.min(p.x, p.x + p.r * s, end, end - q.r * s) - bulge;
	const hi = Math.max(p.x, p.x + p.r * s, end, end - q.r * s) + bulge;
	if (crossings(c.edges, lo, hi) === 0) return 'steady';
	return small || hi - lo <= FLAT ? 'probe' : 'split';
}

/** Samples that expose a brief excursion around the extremum of a tiny cell. */
function probes(c, p, q, sample) {
	const h = q.t - p.t;
	const mid = sample(p.t + h / 2);
	let t = NaN;
	if (!c.edges) {
		const bend = p.x - 2 * mid.x + q.x;
		if (bend !== 0) t = mid.t + (h * (p.x - q.x)) / (4 * bend);
	} else if (p.r * q.r < 0) {
		t = p.t + (h * p.r) / (p.r - q.r);
	}
	if (!(t > p.t && t < q.t) || t === mid.t) return [mid];
	const peak = sample(t);
	return t < mid.t ? [peak, mid] : [mid, peak];
}

/** Find Julian day intervals in which every condition holds. */
export async function election80({ start, end, conditions, position, cancelled = () => false, progress = () => {} }) {
	check(Number.isFinite(start) && Number.isFinite(end) && end > start, 'Invalid time range');
	if (end - start > MAX_DAYS + 1e-9) throw new RangeError('The range is limited to 366 days');
	check(typeof cancelled === 'function', 'cancelled must be a function');
	check(typeof progress === 'function', 'progress must be a function');
	// Slow conditions first: they are cheap and narrow the range for the fast ones.
	const compiled = compile(conditions, position).sort((a, b) => a.acc - b.acc);

	const stopIfCancelled = () => {
		if (cancelled()) throw Object.assign(new Error('Search cancelled'), { name: 'AbortError' });
	};
	stopIfCancelled();
	progress(0);
	let sliceStart = Date.now();
	let found = [{ start, end }];

	for (let i = 0; i < compiled.length && found.length; i++) {
		const c = compiled[i];
		const step = Math.min(MAX_STEP, Math.sqrt(4 / c.acc));
		const next = [];
		const sample = (t) => {
			const { x, r } = c.get(t, position);
			return { t, x, r, on: c.on(x) };
		};

		for (const range of found) {
			let left = sample(range.start);
			let open = left.on ? left.t : null;

			// Record the change between two samples, refined by bisection.
			const settle = (p, q) => {
				if (p.on === q.on) return;
				let a = p.t;
				let b = q.t;
				while (b - a > EDGE) {
					const m = (a + b) / 2;
					if (c.on(c.get(m, position).x) === p.on) a = m;
					else b = m;
				}
				if (q.on) {
					open = b;
				} else {
					if (a > open) next.push({ start: open, end: a });
					open = null;
				}
			};

			const pending = []; // right-hand samples still to reach, nearest last
			while (left.t < range.end) {
				if (!pending.length) {
					const t = left.t + step;
					pending.push(sample(t < range.end ? t : range.end));
				}
				const right = pending[pending.length - 1];
				const verdict = classify(c, left, right);
				if (verdict === 'split') {
					pending.push(sample((left.t + right.t) / 2));
				} else {
					let previous = left;
					if (verdict === 'probe') {
						for (const p of probes(c, left, right, sample)) {
							settle(previous, p);
							previous = p;
						}
					}
					settle(previous, right);
					left = pending.pop();
				}
				if (Date.now() - sliceStart >= SLICE) {
					stopIfCancelled();
					progress((i + (left.t - start) / (end - start)) / compiled.length);
					await new Promise((resolve) => setTimeout(resolve, 0));
					stopIfCancelled();
					sliceStart = Date.now();
				}
			}
			if (open !== null && range.end > open) next.push({ start: open, end: range.end });
		}
		found = next;
		stopIfCancelled();
		if (i < compiled.length - 1 && found.length) progress((i + 1) / compiled.length);
	}
	progress(1);
	stopIfCancelled();
	return found;
}
