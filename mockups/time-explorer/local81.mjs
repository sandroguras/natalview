// local81.mjs
const HORIZON_STEP = 1 / 24; // days; cells are subdivided adaptively
const HOUSE_STEP = 1 / 90; // days; 2500 deg/day * 16 min < 30 deg, so at most one Ascendant ingress
const CURVATURE = 50; // bound on |d2 sin(alt)/dt2| per day^2; diurnal motion gives about 40
const MIN_CELL = 1e-6; // days, about 0.09 s
const ROOT_EPS = 1e-8; // days, about 1 ms
const SLIVER = 1e-7; // days, about 9 ms; shorter pieces are root-finding residue
const MAX_DAYS = 365;
const SLICE_MS = 15;
const RAD = Math.PI / 180;

const mod12 = (n) => ((n % 12) + 12) % 12;
const signOf = (degrees) => mod12(Math.floor(degrees / 30));
const isInt = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;

function validate(windows, conditions, sample, cancelled, progress) {
	if (!Array.isArray(windows)) throw new TypeError('windows must be an array');
	let total = 0;
	let previousEnd = -Infinity;
	for (const w of windows) {
		if (!w || !Number.isFinite(w.start) || !Number.isFinite(w.end)) {
			throw new TypeError('Each window needs finite start and end');
		}
		if (w.end <= w.start) throw new RangeError('Window end must be after its start');
		if (w.start < previousEnd) throw new RangeError('Windows must be sorted and not overlap');
		previousEnd = w.end;
		total += w.end - w.start;
	}
	if (total > MAX_DAYS + 1e-6) throw new RangeError('Windows exceed 365 days');

	if (!Array.isArray(conditions)) throw new TypeError('conditions must be an array');
	if (!isInt(conditions.length, 1, 8)) throw new RangeError('Use 1 to 8 conditions');
	for (const c of conditions) {
		if (!c || (c.kind !== 'horizon' && c.kind !== 'house')) {
			throw new TypeError('Unknown condition kind');
		}
		if (!isInt(c.body, 0, 9)) throw new RangeError('body must be an integer 0 to 9');
		if (c.kind === 'horizon' && typeof c.above !== 'boolean') {
			throw new TypeError('above must be a boolean');
		}
		if (c.kind === 'house' && !isInt(c.house, 1, 12)) {
			throw new RangeError('house must be an integer 1 to 12');
		}
	}
	for (const [name, fn] of Object.entries({ sample, cancelled, progress })) {
		if (typeof fn !== 'function') throw new TypeError(`${name} must be a function`);
	}
}

// flag is false at a and true at b.
function bisect(flag, a, b) {
	while (b - a > ROOT_EPS) {
		const mid = a + (b - a) / 2;
		if (mid <= a || mid >= b) break;
		if (flag(mid)) b = mid;
		else a = mid;
	}
	return a + (b - a) / 2;
}

/**
 * Appends every zero crossing of f in [a, b], in order. The curvature bound decides
 * when a cell is settled:
 * - Same signs: linear interpolation is off by at most C*h^2/8, so larger end values exclude a root.
 * - Opposite signs: f' differs from the mean slope by at most C*h/2, so a steeper cell is monotonic.
 * Anything else is split, which closes in on grazing extrema.
 */
function findCrossings(f, a, fa, b, fb, out) {
	const h = b - a;
	const up = fa > 0;
	const bend = CURVATURE * h * h;
	if (up === fb > 0) {
		if (h <= MIN_CELL || Math.min(Math.abs(fa), Math.abs(fb)) > bend / 8) return;
	} else if (h <= MIN_CELL || Math.abs(fb - fa) > bend / 2) {
		out.push(bisect((t) => f(t) > 0 !== up, a, b));
		return;
	}
	const mid = a + h / 2;
	const fm = f(mid);
	findCrossings(f, a, fa, mid, fm, out);
	findCrossings(f, mid, fm, b, fb, out);
}

function horizonRule({ body, above }, sample) {
	const read = (t) => {
		const alt = sample(t, body)?.alt;
		if (!Number.isFinite(alt)) throw new TypeError('sample must return a finite alt');
		return Math.sin(alt * RAD);
	};
	const cell = (a, fa, b, fb, emit) => {
		const cuts = [];
		findCrossings(read, a, fa, b, fb, cuts);
		let ok = fa > 0 === above;
		let from = a;
		for (const cut of cuts) {
			emit(from, cut, ok);
			from = cut;
			ok = !ok;
		}
		emit(from, b, ok);
	};
	return { step: HORIZON_STEP, read, cell };
}

function houseRule({ body, house }, sample) {
	const read = (t) => {
		const s = sample(t, body);
		if (!Number.isFinite(s?.asc) || !Number.isFinite(s?.lon)) {
			throw new TypeError('sample must return finite asc and lon for houses');
		}
		return { asc: signOf(s.asc), lon: signOf(s.lon), speed: s.speed };
	};
	const matches = (asc, lon) => 1 + mod12(lon - asc) === house;
	const monotone = (a, p, b, q, emit) => {
		const before = matches(p.asc, p.lon);
		const ascFirst = matches(q.asc, p.lon);
		const lonFirst = matches(p.asc, q.lon);
		const after = matches(q.asc, q.lon);
		if (before === ascFirst && before === lonFirst && before === after) {
			emit(a, b, before);
			return;
		}
		// Locate each ingress separately: together they can cancel out in the house number.
		const ascCut = p.asc === q.asc ? b : bisect((t) => read(t).asc !== p.asc, a, b);
		const lonCut = p.lon === q.lon ? b : bisect((t) => read(t).lon !== p.lon, a, b);
		const first = Math.min(ascCut, lonCut);
		const second = Math.max(ascCut, lonCut);
		emit(a, first, before);
		emit(first, second, ascCut < lonCut ? ascFirst : lonFirst);
		emit(second, b, after);
	};
	// A planet can enter a sign and turn back within one cell at a station.
	const cell = (a, p, b, q, emit) => {
		if (p.speed * q.speed < 0) {
			const turn = bisect((t) => read(t).speed < 0 !== p.speed < 0, a, b);
			const mid = read(turn);
			monotone(a, p, turn, mid, emit);
			monotone(turn, mid, b, q, emit);
		} else monotone(a, p, b, q, emit);
	};
	return { step: HOUSE_STEP, read, cell };
}

/**
 * Keeps the parts of the windows where every condition holds.
 * Times are Julian days. Rejects with an AbortError when cancelled() returns true.
 */
export async function local81({ windows, conditions, sample, cancelled = () => false, progress = () => {} } = {}) {
	validate(windows, conditions, sample, cancelled, progress);

	const checkCancelled = () => {
		if (cancelled()) throw new DOMException('Search cancelled', 'AbortError');
	};
	let sliceStart = performance.now();
	const breathe = async (fraction) => {
		progress(Math.min(1, fraction));
		await new Promise((resolve) => setTimeout(resolve, 0));
		checkCancelled();
		sliceStart = performance.now();
	};

	checkCancelled();
	let current = windows.map(({ start, end }) => ({ start, end }));
	// Horizon passes need fewer samples, so they narrow the windows first.
	const ordered = [
		...conditions.filter((c) => c.kind === 'horizon'),
		...conditions.filter((c) => c.kind === 'house')
	];

	for (let index = 0; index < ordered.length && current.length; index += 1) {
		const condition = ordered[index];
		const rule = condition.kind === 'horizon' ? horizonRule(condition, sample) : houseRule(condition, sample);
		const total = current.reduce((sum, w) => sum + w.end - w.start, 0);
		const next = [];
		let finished = 0;

		for (const { start, end } of current) {
			const length = end - start;
			const count = Math.max(1, Math.ceil(length / rule.step));
			const pieces = [];
			const emit = (from, to, ok) => {
				if (!ok || to <= from) return;
				const last = pieces[pieces.length - 1];
				if (last && last.end === from) last.end = to;
				else pieces.push({ start: from, end: to });
			};

			let a = start;
			let atA = rule.read(a);
			for (let i = 1; i <= count; i += 1) {
				const b = i === count ? end : start + (length * i) / count;
				const atB = rule.read(b);
				rule.cell(a, atA, b, atB, emit);
				a = b;
				atA = atB;
				if (performance.now() - sliceStart >= SLICE_MS) {
					await breathe((index + (finished + b - start) / total) / ordered.length);
				}
			}
			for (const piece of pieces) {
				const whole = piece.start === start && piece.end === end;
				if (whole || piece.end - piece.start > SLIVER) next.push(piece);
			}
			finished += length;
		}
		current = next;
	}

	checkCancelled();
	progress(1);
	return current;
}
