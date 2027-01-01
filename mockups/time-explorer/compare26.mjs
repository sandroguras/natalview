// compare26.mjs
const FULL = 360;
const ANGLES = [0, 60, 90, 120, 180];

// Work at 1e-9 degrees so wrapped twins such as 0.1 and 360.1 are true ties.
const snap = (value) => Math.round(value * 1e9) / 1e9;
const normalize = (value) => snap(((value % FULL) + FULL) % FULL) % FULL;

function checkDegrees(values, name) {
	if (!Array.isArray(values)) throw new TypeError(`${name} must be an array`);
	// findIndex also visits holes in sparse arrays.
	const bad = values.findIndex((value) => !Number.isFinite(value));
	if (bad !== -1) throw new TypeError(`${name}[${bad}] must be a finite number`);
}

function checkLimit(value, name) {
	if (!Number.isFinite(value)) throw new TypeError(`${name} must be a finite number`);
	if (value < 0) throw new RangeError(`${name} must not be negative`);
}

// Least-squares nondecreasing fit (pool adjacent violators).
function isotonicFit(targets) {
	const blocks = [];
	for (const target of targets) {
		let block = { mean: target, size: 1 };
		while (blocks.length && blocks.at(-1).mean > block.mean) {
			const previous = blocks.pop();
			const size = previous.size + block.size;
			const total = previous.mean * previous.size + block.mean * block.size;
			block = { mean: total / size, size };
		}
		blocks.push(block);
	}
	return blocks.flatMap(({ mean, size }) => Array(size).fill(mean));
}

// Limit the fit to a window of width slack, placed where its pulls balance.
function closeCircle(fit, slack) {
	let low = fit[0];
	let high = fit.at(-1) - slack;
	if (high <= low) return fit;
	for (let step = 0; step < 60; step++) {
		const middle = (low + high) / 2;
		let pull = 0;
		for (const value of fit) {
			pull += Math.max(0, middle - value) - Math.max(0, value - middle - slack);
		}
		if (pull < 0) low = middle;
		else high = middle;
	}
	const floor = (low + high) / 2;
	return fit.map((value) => Math.min(floor + slack, Math.max(floor, value)));
}

/** Display longitudes in input order, minimizing total squared displacement. */
export function spread26(longitudes, minGap) {
	checkDegrees(longitudes, 'longitudes');
	checkLimit(minGap, 'minGap');
	const count = longitudes.length;
	if (count * minGap > FULL + 1e-9) {
		throw new RangeError('minGap is too large for this many points');
	}
	if (count === 0) return [];

	const sorted = longitudes
		.map((value, index) => ({ value: normalize(value), index }))
		.sort((a, b) => a.value - b.value || a.index - b.index);

	let start = 0;
	let widest = -1;
	for (let k = 0; k < count; k++) {
		const next = k + 1 < count ? sorted[k + 1].value : sorted[0].value + FULL;
		const arc = next - sorted[k].value;
		if (arc > widest) {
			widest = arc;
			start = (k + 1) % count;
		}
	}

	const unrolled = [
		...sorted.slice(start),
		...sorted.slice(0, start).map(({ value, index }) => ({ value: value + FULL, index }))
	];
	// Subtracting k * minGap turns the spacing rule into a nondecreasing rule.
	const fit = isotonicFit(unrolled.map(({ value }, k) => value - k * minGap));
	const placed = closeCircle(fit, Math.max(0, FULL - count * minGap));

	const result = Array(count);
	unrolled.forEach(({ index }, k) => {
		result[index] = normalize(placed[k] + k * minGap);
	});
	return result;
}

/** Major aspects between two charts, closest first. The orb is inclusive. */
export function contacts26(first, second, orb) {
	checkDegrees(first, 'first');
	checkDegrees(second, 'second');
	checkLimit(orb, 'orb');
	const right = second.map(normalize);
	const contacts = [];
	first.map(normalize).forEach((a, i) => {
		right.forEach((b, j) => {
			const difference = Math.abs(a - b);
			const separation = Math.min(difference, FULL - difference);
			for (const angle of ANGLES) {
				const actual = snap(Math.abs(separation - angle));
				if (actual <= orb) contacts.push({ i, j, angle, orb: actual });
			}
		});
	});
	return contacts.sort((a, b) => a.orb - b.orb || a.i - b.i || a.j - b.j || a.angle - b.angle);
}
