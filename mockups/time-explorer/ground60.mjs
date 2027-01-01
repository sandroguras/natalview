const rad = Math.PI / 180,
	dayMs = 86400000,
	epoch = 2440587.5;
const p2 = (x) => (3 * x * x - 1) / 2;
const unit = (lat, lon) => {
	const a = lat * rad,
		b = lon * rad;
	return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)];
};
// IERS Conventions 2010, chapter 7. Keep the dominant degree-two radial term.
// Coordinates are geocentric. Convert the WGS84 geodetic latitude to a radial direction.
export function correction60(vector) {
	const zonal = p2(vector[2]);
	return (12.06 - 0.01 * zonal) * zonal;
}
export function site60(lat, lon) {
	const a = lat * rad;
	const phi = Math.atan2((1 - 1 / 298.257223563) ** 2 * Math.sin(a), Math.cos(a)) / rad;
	const vector = unit(phi, lon);
	return { vector, phi, offset: correction60(vector) };
}
export function earth60(sw, jd, site) {
	const meridian = sw.sidtime(jd) * 15;
	const bodies = [332946.0482, 0.0123000371].map((mass, i) => {
		const [ra, dec, au] = sw.calc_ut(jd, i, 2 | 16 | 2048);
		const vector = unit(dec, ra - meridian);
		const amplitude = 100 * 0.6078 * mass * 6378136.6 * (6378136.6 / (au * 149597870700)) ** 3;
		const value = amplitude * p2(vector.reduce((sum, x, j) => sum + x * site.vector[j], 0));
		return { vector, amplitude, value };
	});
	const [sun, moon] = bodies;
	return { sun, moon, offset: site.offset, total: sun.value + moon.value + site.offset };
}
// Find the actual bounds in UTC, including midnight jumps and repeated hours.
export function bounds60(ms, zone, civil) {
	const key = civil(ms, zone);
	const boundary = (right) => {
		let a = right ? ms : ms - dayMs * 2,
			b = right ? ms + dayMs * 2 : ms;
		while (b - a > 1) {
			const m = Math.floor((a + b) / 2);
			if ((civil(m, zone) === key) === right) a = m;
			else b = m;
		}
		return b;
	};
	const start = boundary(false),
		end = boundary(true);
	return { start, end, hours: (end - start) / 3600000, key };
}
export function series60(sw, bounds, lat, lon) {
	const { start, end } = bounds,
		site = site60(lat, lon);
	const msAt = (minute) => Math.round(start + ((end - start) * minute) / 1440);
	const at = (minute) => earth60(sw, epoch + msAt(minute) / dayMs, site);
	const rows = [];
	for (let minute = 0; minute <= 1440; minute += 5) {
		const q = at(minute);
		rows.push({ minute, sun: q.sun.value, moon: q.moon.value, total: q.total });
	}
	const extrema = {};
	for (const mode of ['total', 'sun', 'moon']) {
		const sample = (m) => {
			const v = at(m);
			return mode === 'total' ? v.total : v[mode].value;
		};
		const best = (sign) => {
			const last = 1440 - (1440 * 1000) / (end - start);
			const candidates = [0, last];
			// Refine both boundary intervals as well as all sampled local extrema.
			for (let i = 0; i < rows.length; i++) {
				const y = sign * rows[i][mode];
				if (i > 0 && i < rows.length - 1 && (y < sign * rows[i - 1][mode] || y < sign * rows[i + 1][mode]))
					continue;
				let a = Math.max(0, rows[i].minute - 5),
					b = Math.min(last, rows[i].minute + 5);
				for (let j = 0; j < 16; j++) {
					const step = (b - a) / 3;
					if (sign * sample(a + step) < sign * sample(b - step)) a += step;
					else b -= step;
				}
				candidates.push((a + b) / 2);
			}
			return candidates
				.map((minute) => ({ minute, value: sample(minute) }))
				.sort((x, y) => sign * (y.value - x.value))[0];
		};
		extrema[mode] = { low: best(-1), high: best(1) };
	}
	return { rows, site, at, msAt, extrema };
}
