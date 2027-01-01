const rad = Math.PI / 180;
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const unit = (v) => v.map((x) => x / Math.hypot(...v));
const dir = (lon, lat) => [
	Math.cos(lon * rad) * Math.cos(lat * rad),
	Math.sin(lon * rad) * Math.cos(lat * rad),
	Math.sin(lat * rad)
];
const flags = 2 | 16 | 64 | 16384; // Barycentric, geometric, mean axes.
function vectors(sw, t, id, frame) {
	const row = sw.fixstar2_ut(',' + id, t, flags | frame);
	if (!row || !Number.isFinite(row[0] + row[1])) return null;
	return dir(row[0], row[1]);
}

// Express the same two stellar directions in two frames at the same epoch.
// Proper motion then cancels in the frame rotation. This uses Swiss long-term
// precession without extrapolating a fixed obliquity or a constant rotation rate.
export function pole51(sw, t) {
	function basis(frame) {
		const a = vectors(sw, t, 'alCMa', frame),
			b = vectors(sw, t, 'alLyr', frame);
		if (!a || !b) return null;
		const z = unit(cross(a, b));
		return [a, cross(z, a), z];
	}
	const eq = basis(2048),
		ecl = basis(32);
	if (!eq || !ecl) return null;
	const axis = (k) =>
		[0, 1, 2].map((i) =>
			dot(
				eq.map((q) => q[k]),
				ecl.map((q) => q[i])
			)
		);
	return { pole: axis(2), equinox: axis(0), tilt: sw.calc_ut(t, -1, 2)[1] };
}
export function poleStars51(sw, t, stars, pole) {
	return stars
		.flatMap((star) => {
			const v = vectors(sw, t, star.id, 32);
			if (!v) return [];
			const distance = Math.acos(Math.max(-1, Math.min(1, dot(v, pole)))) / rad;
			return [{ ...star, v, distance }];
		})
		.sort((a, b) => a.distance - b.distance);
}

export function horizon51(A, jd, lat, lng, stars) {
	const rotation = A.Rotation_EQJ_HOR(jd - 2451545, new A.Observer(lat, lng, 0));
	const gal = A.CombineRotation(A.Rotation_GAL_EQJ(), rotation);
	function convert(m, v) {
		const [north, west, up] = [0, 1, 2].map((k) =>
			dot(
				v,
				m.rot.map((q) => q[k])
			)
		);
		return { az: (Math.atan2(-west, north) / rad + 360) % 360, alt: Math.atan2(up, Math.hypot(north, west)) / rad };
	}
	const band = Array.from({ length: 360 }, (_, i) => convert(gal, dir(i, 0)));
	return { band, stars: stars.map((s) => ({ ...s, ...convert(rotation, dir(s.lon, s.lat)) })) };
}

// Find the next geometric horizon crossing by sampling the galactic center only.
export function crossing51(A, jd, lat, lng, rising, hi) {
	const observer = new A.Observer(lat, lng, 0);
	const center = A.Rotation_GAL_EQJ().rot[0];
	const altitude = (t) =>
		dot(
			center,
			A.Rotation_EQJ_HOR(t - 2451545, observer).rot.map((q) => q[2])
		) * (rising ? 1 : -1);
	const start = jd + 1 / 86400,
		end = Math.min(jd + 1.01, hi);
	if (start >= end) return null;
	// Split the day at both extrema. A grazing pass can cross twice between samples.
	const step = 1 / 144;
	const knots = [start, end];
	let previous = altitude(start - step),
		current = altitude(start);
	for (let t = start; t < end + step; t += step) {
		const next = altitude(t + step);
		if ((current - previous) * (next - current) <= 0) {
			const direction = current > previous ? 1 : -1;
			let a = Math.max(start, t - step),
				b = Math.min(t + step, end);
			for (let k = 0; k < 24; k++) {
				const l = a + (b - a) / 3,
					r = b - (b - a) / 3;
				if (direction * altitude(l) > direction * altitude(r)) b = r;
				else a = l;
			}
			knots.push((a + b) / 2);
		}
		previous = current;
		current = next;
	}
	knots.sort((a, b) => a - b);
	for (let i = 1; i < knots.length; i++) {
		let a = knots[i - 1],
			b = knots[i];
		if (altitude(a) >= 0 || altitude(b) < 0) continue;
		for (let k = 0; k < 28; k++) {
			const mid = (a + b) / 2;
			if (altitude(mid) < 0) a = mid;
			else b = mid;
		}
		return (a + b) / 2;
	}
	return null;
}

export function globe51(canvas, { dark, stars, frame, path, roll, tilt, hover, signs, year }) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		d = globalThis.devicePixelRatio || 1;
	canvas.width = w * d;
	canvas.height = h * d;
	const c = canvas.getContext('2d');
	c.scale(d, d);
	c.translate(w / 2, h / 2);
	const r = Math.min(w, h) * 0.394,
		a = (roll + 13) * rad,
		b = tilt * rad;
	const ink = dark ? '#c6d5fc' : '#344770',
		gold = dark ? '#ffdb93' : '#8d5106',
		rose = dark ? '#ff7596' : '#b31c51';
	function project([x, y, z], k = 1) {
		const u = x * Math.cos(a) - y * Math.sin(a),
			v = x * Math.sin(a) + y * Math.cos(a);
		return [r * k * u, -r * k * (z * Math.cos(b) + v * Math.sin(b)), v * Math.cos(b) - z * Math.sin(b)];
	}
	function line(points, color, alpha, width = 1) {
		c.globalAlpha = alpha;
		c.strokeStyle = color;
		c.lineWidth = width;
		c.beginPath();
		points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
		c.stroke();
		c.globalAlpha = 1;
	}
	function dotAt([x, y], color, size, glow = 0) {
		c.fillStyle = color;
		c.shadowBlur = glow;
		c.shadowColor = color;
		c.beginPath();
		c.arc(x, y, size, 0, Math.PI * 2);
		c.fill();
		c.shadowBlur = 0;
	}
	const text = (v, [x, y], color, size = 11) => {
		c.font = size + 'px Plex,sans-serif';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.fillStyle = color;
		c.fillText(v, x, y);
	};
	const circle = (f, n = 120) => Array.from({ length: n + 1 }, (_, i) => f((i * 360) / n));
	line(
		circle((l) => [r * Math.cos(l * rad), r * Math.sin(l * rad)]),
		ink,
		0.24
	);
	for (let lon = 0; lon < 180; lon += 30)
		line(
			circle((t) => project(dir(lon, t))),
			ink,
			0.095
		);
	for (let lat = -60; lat <= 60; lat += 30)
		line(
			circle((lon) => project(dir(lon, lat))),
			ink,
			0.11
		);
	for (const k of [1, 1.17])
		line(
			circle((lon) => project(dir(lon, 0), k)),
			gold,
			0.68
		);
	for (let i = 0; i < 12; i++) {
		const v = dir(i * 30, 0);
		line([project(v), project(v, 1.17)], gold, 0.6);
		text(signs[i], project(dir(i * 30 + 15, 0), 1.085), gold, Math.min(18, Math.max(10, r * 0.084)));
	}
	const points = path.map((q) => project(q.pole));
	line(points, gold, 0.12, 6);
	line(points, gold, 0.8, 1.2);
	const hits = [];
	for (let i = 0; i < points.length; i += 20) {
		const pt = points[i];
		dotAt(pt, gold, 1.9);
		if (r > 155 && i % 60 === 0) text(String(path[i].year), [pt[0], pt[1] - 10], gold, 10);
	}
	const visible = stars.map((s, i) => ({ s, i, p: project(s.v) }));
	for (const { s, i, p } of visible) {
		const hot = i === 0 || hover === i;
		c.globalAlpha = hot ? 1 : p[2] > 0 ? 0.38 : 0.9;
		dotAt(p, hot ? gold : ink, hot ? 3.7 : Math.max(0.7, 1.9 - s.mag * 0.31), hot ? 12 : 0);
		c.globalAlpha = 1;
		hits.push({ p, i });
	}
	const pole = project(frame.pole, 1.06),
		eq = project(frame.equinox);
	line([pole, [-pole[0], -pole[1]]], ink, 0.18, 6);
	line([pole, [-pole[0], -pole[1]]], ink, 1, 1.6);
	line([[0, 0], eq], rose, 0.95, 1.8);
	dotAt(eq, rose, 3.5, 12);
	dotAt(pole, ink, 3.5, 12);
	dotAt([0, 0], gold, 4, 12);
	const label = (str, p, dy, color) => {
		const edge = Math.max(0, w / 2 - str.length * 3.5 - 5);
		const x = Math.max(-edge, Math.min(edge, p[0]));
		const y = Math.max(11 - h / 2, Math.min(h / 2 - 11, p[1] + dy));
		const width = str.length * 7 + 8;
		c.fillStyle = dark ? 'rgba(12,17,36,.94)' : 'rgba(253,248,240,.96)';
		c.fillRect(x - width / 2, y - 9, width, 18);
		text(str, [x, y], color);
	};
	label('0° ♈︎', eq, 14, rose);
	label(stars[0].name + ' · ' + year, pole, -18, gold);
	if (hover >= stars.length && points[hover - stars.length]) dotAt(points[hover - stars.length], rose, 4, 8);
	return (x, y) => {
		let best = 9,
			id = -1;
		function check(pt, i) {
			const d = Math.hypot(x - w / 2 - pt[0], y - h / 2 - pt[1]);
			if (d < best) {
				id = i;
				best = d;
			}
		}
		points.forEach((pt, i) => check(pt, i + stars.length));
		for (const { p, i } of hits) check(p, i);
		return id;
	};
}
