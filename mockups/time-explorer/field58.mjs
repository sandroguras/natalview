// IGRF input uses Schmidt semi-normalized coefficients in nT. Cartesian positions
// are Earth-fixed, in units of the IGRF reference radius.
const R = 6371.2,
	A = 6378.137 / R,
	B = A * (1 - 1 / 298.257223563),
	rad = Math.PI / 180;
const mul = (p, k) => p.map((x) => x * k);
const add = (p, q, k) => p.map((x, i) => x + q[i] * k);
const norm = (p) => Math.hypot(...p);
const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0);
const surface = (p) => Math.hypot(p[0] / A, p[1] / A, p[2] / B);
const unit = (p) => mul(p, 1 / norm(p));
export function position58(lat, lon) {
	const f = lat * rad,
		l = lon * rad,
		n = (A * A) / Math.hypot(A * Math.cos(f), B * Math.sin(f));
	return [n * Math.cos(f) * Math.cos(l), n * Math.cos(f) * Math.sin(l), n * (B / A) ** 2 * Math.sin(f)];
}
export function location58([x, y, z]) {
	const h = Math.hypot(x, y),
		e = 1 - (B / A) ** 2;
	let lat = Math.atan2(z, h * (1 - e));
	for (let i = 0; i < 6; i++) {
		const t = Math.sin(lat);
		lat = Math.atan2(z + (A * e * t) / Math.sqrt(1 - e * t * t), h);
	}
	return {
		lat: lat / rad,
		lon: Math.atan2(y, x) / rad,
		km: Math.max(0, R * (z * Math.sin(lat) + h * Math.cos(lat) - A * Math.sqrt(1 - e * Math.sin(lat) ** 2)))
	};
}
export function parse58(text) {
	return text
		.trim()
		.split('\n')
		.map((row) => {
			const [key, ...fields] = row.split(/\s+/);
			const [n, m, ...values] = fields.map(Number);
			let weight = m === 0 ? 1 : 2;
			for (let j = n - m + 1; j <= n + m; j++) weight /= j;
			return { key, n, m, values, scale: Math.sqrt(weight) };
		});
}
export function field58(rows, year, dipole = false) {
	if (year < 1900 || year > 2030 || !Number.isFinite(year)) throw RangeError('Outside IGRF-14');
	const i = Math.min(25, Math.floor((year - 1900) / 5)),
		dt = year - 1900 - i * 5;
	const g = new Float64Array(196),
		h = new Float64Array(196);
	for (const { key, n, m, values: v, scale } of rows) {
		const slope = i === 25 ? v[i + 1] : (v[i + 1] - v[i]) / 5;
		(key === 'g' ? g : h)[14 * n + m] = (v[i] + dt * slope) * scale;
	}
	const axis = unit([-g[15], -h[15], -g[14]]);
	const degree = dipole ? 1 : 13;
	function vector(p) {
		const r = norm(p),
			lon = Math.atan2(p[1], p[0]),
			theta = Math.max(1e-8, Math.min(Math.PI - 1e-8, Math.atan2(Math.hypot(p[0], p[1]), p[2])));
		const c = Math.cos(theta),
			s = Math.sin(theta),
			x = Math.cos(lon),
			y = Math.sin(lon);
		let br = 0,
			bt = 0,
			bl = 0,
			diag = 1;
		// Associated Legendre functions without Condon–Shortley phase. For each
		// order, retain the preceding two degrees for the derivative and recurrence.
		for (let m = 0; m <= degree; m++) {
			if (m) diag *= s * (2 * m - 1);
			const a = Math.cos(m * lon),
				b = Math.sin(m * lon);
			let prev = 0,
				current = diag,
				k = r ** (-m - 2);
			for (let n = m; n <= degree; n++, k /= r) {
				const j = 14 * n + m,
					t = (g[j] * a + h[j] * b) * k;
				br += (n + 1) * t * current;
				bt -= (t * (n * c * current - (n + m) * prev)) / s;
				bl += (m * (g[j] * b - h[j] * a) * k * current) / s;
				const next = ((2 * n + 1) * c * current - (n + m) * prev) / (n + 1 - m);
				prev = current;
				current = next;
			}
		}
		return [(br * s + bt * c) * x - bl * y, (br * s + bt * c) * y + bl * x, br * c - bt * s];
	}
	return { axis, vector };
}
export function trace58(model, lat, lon) {
	const origin = position58(lat, lon),
		f = model.vector(origin),
		a = lat * rad,
		b = lon * rad;
	const north = dot(f, [-Math.sin(a) * Math.cos(b), -Math.sin(a) * Math.sin(b), Math.cos(a)]);
	const east = dot(f, [-Math.sin(b), Math.cos(b), 0]);
	const down = -dot(f, [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)]);
	const dir = (p) => mul(unit(model.vector(p)), down > 0 ? -1 : 1);
	const advance = (p, h) => {
		const k = dir(p),
			l = dir(add(p, k, h / 2)),
			m = dir(add(p, l, h / 2)),
			n = dir(add(p, m, h));
		return p.map((x, i) => x + (h * (k[i] + 2 * l[i] + 2 * m[i] + n[i])) / 6);
	};
	const track = [origin],
		strength = [norm(f)],
		distance = [0];
	let apex = 0,
		closed = false;
	for (let i = 0; i < 1400; i++) {
		const p = track[i],
			step = 0.012 * norm(p);
		let q = advance(p, step);
		const limit = norm(q) >= 10;
		if (limit || surface(q) <= 1) {
			let lo = 0,
				hi = step;
			for (let j = 0; j < 28; j++) {
				const mid = (lo + hi) / 2;
				const point = advance(p, mid);
				if (limit ? norm(point) < 10 : surface(point) > 1) lo = mid;
				else hi = mid;
			}
			q = advance(p, hi);
			closed = !limit;
		}
		track.push(q);
		strength.push(norm(model.vector(q)));
		distance.push(distance[i] + norm(add(q, p, -1)) * R);
		if (norm(q) > norm(track[apex])) apex = i + 1;
		if (closed || limit) break;
	}
	return {
		track,
		strength,
		distance,
		apex,
		closed,
		axis: model.axis,
		declination: Math.atan2(east, north) / rad,
		inclination: Math.atan2(down, Math.hypot(north, east)) / rad
	};
}
