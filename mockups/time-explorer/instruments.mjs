// Numerical helpers for the instrument views. All times are UTC Julian days.
export function foldDial(lon) {
	return ((lon % 90) + 90) % 90;
}
export function unwrapTrack(track) {
	let previous;
	return track.map(([t, lon, lat]) => {
		const next = previous === undefined ? lon : lon + 360 * Math.round((previous - lon) / 360);
		previous = next;
		return [t, next, lat];
	});
}
export function solarTrack(sw, at) {
	// Request only central solar eclipses. Swiss tret[6..7] bounds the central line.
	const event = sw.sol_eclipse_when_glob(at - 1, 2, 1 | 4 | 8 | 32, false);
	if (!event) return null;
	const { tret } = event;
	const [start, end] = [tret[6], tret[7]];
	if (!(start < end && start <= tret[0] && tret[0] <= end)) return null;
	const paths = [];
	let path = [];
	for (let k = 0; k <= 180; k++) {
		const t = start + ((end - start) * k) / 180,
			where = sw.sol_eclipse_where(t, 2);
		if (!where || !(where.retFlag & 1)) {
			path = [];
			continue;
		}
		const [x, y] = where.geopos;
		if (!path.length || Math.abs(path.at(-1)[1] - x) > 180) {
			path = [];
			paths.push(path);
		}
		path.push([t, x, y]);
	}
	return paths.length ? { paths, peak: tret[0] } : null;
}
export function yearReturns(birth, at, position, latest) {
	const first = latest(birth, at, position);
	return Array.from({ length: 9 }, (_, i) => latest(birth, first + 365.2422 * (i - 4) + 15, position));
}
export function projected11(radius, angle, height, tilt) {
	const a = (angle * Math.PI) / 180,
		b = (tilt * Math.PI) / 180,
		y = radius * Math.sin(a);
	return [radius * Math.cos(a), y * Math.sin(b) - height * Math.cos(b), y * Math.cos(b) + height * Math.sin(b)];
}
