// angles20.mjs
// Sign bands and sign changes for AC (row 0) and MC (row 1). Times are Julian days.
// A sign entered and left again between two samples (under 4 minutes) can be missed.
const SECOND = 1 / 86400;
const TOLERANCE = SECOND / 50; // bisection width, well inside the 0.1 s target
const SLIVER = SECOND / 10; // shorter bands cannot be told from rounding
const GAP = SECOND / 2; // crossing20 ignores changes this close to its origin
const STEP = 1 / 400; // 3.6 minutes
const MAX_SPAN = 1.25;
const MAX_CHANGES = 12; // per row and sampling step

function signsAt(angles, time) {
	const pair = angles(time);
	// Read both values at once, so the callback may reuse its buffer.
	return [0, 1].map((row) => {
		const degrees = pair?.[row];
		if (!Number.isFinite(degrees)) throw new TypeError('angles(t) must return two finite longitudes');
		return Math.floor((((degrees % 360) + 360) % 360) / 30) % 12;
	});
}

// All changes in (a, b], oldest first. Each time is the first instant known to have the new sign.
function changesIn(a, b, from, to, row, angles) {
	const found = [];
	let since = a;
	let sign = from;
	for (let i = 0; i < MAX_CHANGES && sign !== to; i++) {
		let left = since;
		let right = b;
		let next = to;
		while (right - left > TOLERANCE) {
			const middle = left + (right - left) / 2;
			if (middle <= left || middle >= right) break; // floating point limit
			const current = signsAt(angles, middle)[row];
			if (current === sign) {
				left = middle;
			} else {
				right = middle;
				next = current;
			}
		}
		found.push({ time: right, sign: next });
		since = right;
		sign = next;
	}
	if (sign !== to) found.push({ time: b, sign: to });
	return found;
}

function append(list, { time, sign }, end) {
	if (end - time < SLIVER) return; // no phantom last band
	const last = list.at(-1);
	if (time - last.start >= SLIVER) {
		last.end = time;
		list.push({ start: time, end, sign });
		return;
	}
	last.sign = sign; // absorb a sliver, such as reverse motion starting exactly on a cusp
	const previous = list.at(-2);
	if (previous?.sign === sign) {
		list.pop();
		previous.end = end;
	}
}

/** Returns [acBands, mcBands], each a contiguous list of {start, end, sign}. Throws on bad input. */
export function bands20(start, end, angles) {
	if (!Number.isFinite(start) || !Number.isFinite(end)) throw new TypeError('start and end must be finite');
	if (typeof angles !== 'function') throw new TypeError('angles must be a function');
	const span = end - start;
	// The small allowance covers Julian day rounding.
	if (span <= 0 || span > MAX_SPAN + 1e-8) throw new RangeError('range must be above 0 and up to 1.25 days');

	const steps = Math.max(24, Math.ceil(span / STEP));
	let a = start;
	let before = signsAt(angles, start);
	const bands = before.map((sign) => [{ start, end, sign }]);
	for (let i = 1; i <= steps; i++) {
		const b = i === steps ? end : start + (span * i) / steps;
		if (b <= a) continue; // range close to floating point resolution
		const after = signsAt(angles, b);
		bands.forEach((list, row) => {
			for (const change of changesIn(a, b, before[row], after[row], row, angles)) append(list, change, end);
		});
		a = b;
		before = after;
	}
	return bands;
}

/**
 * Nearest change within a day after (1) or before (-1) time, or null.
 * The sign is the one just after the change in forward time. Throws on bad input.
 */
export function crossing20(time, row, direction, angles) {
	if (!Number.isFinite(time)) throw new TypeError('time must be finite');
	if (row !== 0 && row !== 1) throw new RangeError('row must be 0 or 1');
	if (direction !== -1 && direction !== 1) throw new RangeError('direction must be -1 or 1');
	if (typeof angles !== 'function') throw new TypeError('angles must be a function');

	const origin = time + direction * GAP;
	const limit = time + direction;
	const steps = Math.ceil(1 / STEP);
	let near = origin;
	let nearSign = signsAt(angles, near)[row];
	for (let i = 1; i <= steps; i++) {
		const far = i === steps ? limit : origin + ((limit - origin) * i) / steps;
		const farSign = signsAt(angles, far)[row];
		if (farSign !== nearSign) {
			return direction > 0
				? changesIn(near, far, nearSign, farSign, row, angles)[0]
				: changesIn(far, near, farSign, nearSign, row, angles).at(-1);
		}
		near = far;
		nearSign = farSign;
	}
	return null;
}
