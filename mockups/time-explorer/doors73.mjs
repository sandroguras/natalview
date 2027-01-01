export function room73(sw, t, lat, lng) {
	return [sw.calc_ut(t, 0, 2)[0], sw.calc_ut(t, 1, 2)[0], sw.houses_ex(t, 2, lat, lng, 'E').ascmc[0]].map((v) =>
		Math.floor(v / 30)
	);
}
export function index73(signs) {
	if (signs.length !== 3 || !signs.every((v) => Number.isInteger(v) && v >= 0 && v < 12))
		throw new RangeError('Expected three signs');
	return 1 + signs[0] * 144 + signs[1] * 12 + signs[2];
}

// Refine every crossed 30° boundary, including short intervals near the polar
// circles. Restrict each successive search to the preceding sign windows.
function intervals73(lo, hi, step, read, target) {
	const results = [];
	let left = lo,
		prev = read(left),
		start = Math.floor(prev / 30) === target ? lo : null;
	while (left < hi) {
		const right = Math.min(left + step, hi),
			next = read(right);
		if (!Number.isFinite(prev + next)) throw new RangeError('No position');
		const end = next + (next < prev ? 360 : 0);
		if (end - prev >= 180) throw new RangeError('Discontinuous ascendant');
		for (let boundary = (Math.floor(prev / 30) + 1) * 30; boundary <= end; boundary += 30) {
			let a = left,
				b = right;
			while (b - a > 1e-7) {
				const mid = (a + b) / 2;
				if ((read(mid) - boundary + 720) % 360 < 180) b = mid;
				else a = mid;
			}
			if (start !== null && b > start) results.push([start, b]);
			start = (boundary / 30) % 12 === target ? b : null;
		}
		prev = next;
		left = right;
	}
	if (start !== null && hi > start) results.push([start, hi]);
	return results;
}

export function doors73(sw, t, lat, lng, signs, lo, hi, span = 400) {
	index73(signs);
	if (Math.abs(lat) >= 66.5) return null;
	const start = Math.max(lo, t - span),
		end = Math.min(hi, t + span);
	const windows = [];
	const sun = (d) => sw.calc_ut(d, 0, 2)[0],
		moon = (d) => sw.calc_ut(d, 1, 2)[0],
		asc = (d) => sw.houses_ex(d, 2, lat, lng, 'E').ascmc[0];
	for (const [a, b] of intervals73(start, end, 10, sun, signs[0])) {
		for (const [c, d] of intervals73(a, b, 1, moon, signs[1])) {
			for (const [at, until] of intervals73(c, d, Math.abs(lat) > 65 ? 1 / 720 : 1 / 24, asc, signs[2])) {
				windows.push({ at, until, mid: (at + until) / 2 });
			}
		}
	}
	return windows;
}

// Cache a wider interval during playback. Clip the cached results to the
// requested time span, retaining true ingress/egress at internal boundaries.
export function visits73(sw, lo, hi) {
	let key, anchor, windows;
	return (t, lat, lng, signs) => {
		const id = [lat, lng, index73(signs)].join('/');
		if (key !== id || Math.abs(t - anchor) > 16) {
			windows = doors73(sw, t, lat, lng, signs, lo, hi, 416);
			key = id;
			anchor = t;
		}
		if (windows === null) return null;
		return windows
			.filter((w) => w.until > t - 400 && w.at < t + 400)
			.map((w) => {
				const at = Math.max(w.at, t - 400),
					until = Math.min(w.until, t + 400);
				return { at, until, mid: (at + until) / 2 };
			});
	};
}
