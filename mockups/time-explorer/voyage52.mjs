const AU = 149597870.7,
	C = 299792.458,
	LY = C * 365.25 * 86400,
	R = 6371,
	rad = Math.PI / 180;
export const limits52 = [0.03, 110000 * LY];
export function distance52(k) {
	const fmt = (x) => Number(x.toPrecision(4)).toLocaleString('en-GB', { maximumFractionDigits: 4 });
	return k >= LY * 0.1
		? fmt(k / LY) + ' ly'
		: k > AU * 0.1
			? fmt(k / AU) + ' AU'
			: k >= 1
				? fmt(k) + ' km'
				: fmt(k * 1000) + ' m';
}
export function delay52(k) {
	const t = k / C;
	if (t < 0.001) return (t * 1e6).toFixed(2) + ' µs';
	if (t < 60) return t.toFixed(2) + ' s';
	if (t < 3600) return Math.floor(t / 60) + ' min ' + (Math.floor(t) % 60) + ' s';
	if (t < 86400) return Math.floor(t / 3600) + ' h ' + Math.floor((t % 3600) / 60) + ' min';
	if (t < 31557600) return (t / 86400).toFixed(1) + ' days';
	return (t / 31557600).toFixed(2) + ' years';
}
export function reception52(sw, jd) {
	const clock = (t) => new Date(Math.floor((t - 2440587.5) * 86400 + 0.0001) * 1000).toISOString().slice(11, 19);
	return Array.from({ length: 10 }, (_, i) => {
		const [lon, lat, au] = sw.calc_ut(jd, i, 2);
		const km = au * AU,
			seconds = km / C,
			departure = jd - seconds / 86400;
		return { lon, lat, km, seconds, departure, clock: clock(departure) };
	});
}
export function stops52(planets, age) {
	const stops = [
		['Ground', 0.03],
		['Earth', R * 1.2],
		['Moon', planets[1].km],
		['Sun', planets[0].km],
		['Neptune', planets[8].km],
		['One light-year', LY],
		['Nearby stars', 8 * LY],
		['Star field', 200 * LY],
		['Galaxy', limits52[1]]
	];
	if (age > 0 && age * LY >= 0.03) stops.push(['Birth light', age * LY]);
	return stops.sort((a, b) => a[1] - b[1]);
}
const mul = (p, k) => p.map((x) => x * k);
const add = (p, q) => p.map((x, i) => x + q[i]);
const dot = (v, q) => v.reduce((s, x, i) => s + x * q[i], 0);
const unit = (p) => mul(p, 1 / Math.hypot(...p));
function vector({ az, alt }) {
	const h = Math.cos(alt * rad);
	return [h * Math.sin(az * rad), h * Math.cos(az * rad), Math.sin(alt * rad)];
}
export function camera52(range, roll, tilt) {
	const right = vector({ az: 90 + roll, alt: 0 });
	const up = vector({ az: roll, alt: 90 - tilt });
	const back = vector({ az: roll + 180, alt: tilt });
	const focus = [0, 0, R / (1 + (range / R) ** 2)];
	const eye = add(focus, mul(back, range + R - focus[2]));
	const project = (p) => {
		const v = add(p, mul(eye, -1)),
			depth = -dot(v, back);
		return depth > 0 ? [dot(v, right) / depth, -dot(v, up) / depth] : null;
	};
	return { project, eye, focus, right, up };
}

export function voyage52(
	canvas,
	{ range, roll, tilt, lat, lng, land, band, stars, planets, dark, age, selected, hover }
) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		d = globalThis.devicePixelRatio || 1;
	canvas.width = w * d;
	canvas.height = h * d;
	const c = canvas.getContext('2d');
	c.scale(d, d);
	c.translate(w / 2, h / 2);
	const { eye, project, up, right } = camera52(range, roll, tilt);
	const scale = Math.min(w, h) * 0.52;
	const gold = dark ? '#ffda94' : '#805019',
		ink = dark ? '#d4e1ff' : '#354c75',
		rose = dark ? '#ff92a9' : '#9e2442';
	const at = (p) => {
		const q = project(p);
		return q && mul(q, scale);
	};
	const visible = (p) => p && Math.abs(p[0]) < w / 2 && Math.abs(p[1]) < h / 2;
	function path(points, color, alpha, width = 1, fill = false) {
		c.beginPath();
		let prev = null;
		for (const q of points) {
			if (q) {
				if (!prev) c.moveTo(...q);
				else c.lineTo(...q);
			}
			prev = q;
		}
		c.globalAlpha = alpha;
		if (fill) {
			c.fillStyle = color;
			c.fill();
		} else {
			c.lineWidth = width;
			c.strokeStyle = color;
			c.stroke();
		}
		c.globalAlpha = 1;
	}
	function dotAt(p, r, color, glow = 0) {
		if (!visible(p)) return;
		c.shadowBlur = glow;
		c.shadowColor = color;
		c.beginPath();
		c.arc(...p, r, 0, 2 * Math.PI);
		c.fillStyle = color;
		c.fill();
		c.shadowBlur = 0;
	}
	const boxes = [];
	function text(q, label, color) {
		if (!visible(q)) return;
		const [x, y] = q;
		c.font = '11px Plex,sans-serif';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		const half = c.measureText(label).width / 2;
		if (
			Math.abs(x) + half > w / 2 ||
			Math.abs(y) > h / 2 - 7 ||
			boxes.some((b) => Math.abs(b.y - y) < 15 && Math.abs(b.x - x) < half + b.half + 3)
		)
			return;
		boxes.push({ x, y, half });
		c.fillStyle = color;
		c.fillText(label, x, y);
	}
	const circle = (fn) => Array.from({ length: 145 }, (_, i) => fn((i * Math.PI) / 72));
	const hits = [];
	const east = vector(band[90]),
		center = vector(band[0]);
	if (range > 500 * LY) {
		// Illustrative spirals in the galactic plane, with the Sun offset from the center.
		const core = mul(center, 26000 * LY);
		let seed = 812;
		const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
		for (let i = 0; i < 5700; i++) {
			const k = rand() ** 1.6,
				a = k * 6 + ((i % 4) * Math.PI) / 2 + (rand() - 0.5) * 0.72;
			const v = add(mul(center, Math.cos(a)), mul(east, Math.sin(a)));
			const p = at(add(core, mul(v, k * 50000 * LY)));
			c.globalAlpha = 0.18 + 0.45 * rand();
			dotAt(p, rand() + 0.24, k < 0.25 ? gold : ink);
		}
		c.globalAlpha = 1;
		const q = at(core);
		if (q) {
			dotAt(q, 4, gold, 18);
			text([q[0], q[1] - 14], 'Galactic center', gold);
		}
	}
	function blocked(pt) {
		if (range > 100 * R) return false;
		const v = add(pt, mul(eye, -1)),
			t = Math.max(0, Math.min(1, -dot(v, eye) / dot(v, v)));
		return Math.hypot(...add(eye, mul(v, t))) < R;
	}
	const dots = stars.map((s, i) => {
		const pt = mul(vector(s), s.km);
		return { s, i, p: blocked(pt) ? null : at(pt) };
	});
	for (const { s, i, p } of dots) {
		if (!visible(p)) continue;
		const hot = hover === i + 10 || selected === i + 10;
		dotAt(p, hot ? 3.4 : Math.max(0.7, 2.1 - s.mag * 0.34), hot ? gold : ink, hot ? 10 : 2);
		hits.push({ p, i: i + 10 });
	}
	if (range < 100 * R) {
		const z = unit(eye),
			dist = Math.hypot(...eye),
			k = (R * R) / dist,
			r = Math.sqrt(R * R - k * k);
		const tangent = unit(add(up, mul(z, -dot(z, up))));
		const limb = circle((a) => at(add(mul(z, k), add(mul(right, r * Math.cos(a)), mul(tangent, r * Math.sin(a))))));
		// When the near horizon fills the screen, close its silhouette below the frame.
		if (limb.some((p) => !p)) {
			const edge = limb.filter(Boolean).sort((a, b) => a[0] - b[0]);
			path([...edge, [w, h], [-w, h]], dark ? '#192745' : '#d4deec', 1, 1, true);
		} else path(limb, dark ? '#192745' : '#d4deec', 1, 1, true);
		path(limb, ink, 0.9, 1.4);
		const surface = (x, y) => at([x, y, Math.sqrt(Math.max(0, R * R - x * x - y * y))]);
		if (range < R * 0.25) {
			for (let i = -12; i <= 12; i++)
				for (const swap of [false, true]) {
					const row = Array.from({ length: 80 }, (_, j) => {
						const x = i * range * 0.22,
							y = (j - 16) * range * 0.12;
						return swap ? surface(y, x) : surface(x, y);
					});
					path(row, gold, 0.2);
				}
		} else {
			const north = lat * rad;
			for (const coast of land) {
				path(
					coast.map(([l, b]) => {
						const lon = (l - lng) * rad,
							v = b * rad,
							u = Math.cos(v) * Math.cos(lon);
						const point = mul(
							[
								Math.cos(v) * Math.sin(lon),
								Math.sin(v) * Math.cos(north) - u * Math.sin(north),
								Math.sin(v) * Math.sin(north) + u * Math.cos(north)
							],
							R
						);
						return dot(point, eye) > R * R ? at(point) : null;
					}),
					ink,
					0.68,
					0.9
				);
			}
		}
		const site = at([0, 0, R]);
		if (site && eye[2] > R) {
			dotAt(site, 3, rose, 12);
			text([site[0], site[1] - 15], 'Birthplace', rose);
		}
	} else dotAt(at([0, 0, 0]), 3.5, ink, 12);
	if (age > 0 && range / LY > age * 0.25 && range / LY < age * 10) {
		const ring = circle((a) => at(add(mul(right, age * LY * Math.cos(a)), mul(up, age * LY * Math.sin(a)))));
		path(ring, rose, 0.95, 1.5);
	}
	for (const q of dots
		.filter((q) => visible(q.p))
		.sort((a, b) => Number(b.i + 10 === selected) - Number(a.i + 10 === selected) || a.s.km - b.s.km)) {
		if ((q.s.km < range * 2 && q.s.km > range * 0.04) || q.i + 10 === hover || q.i + 10 === selected)
			text([q.p[0], q.p[1] - 11], q.s.name, ink);
	}
	if (range < LY * 0.015)
		for (const [i, q] of [...planets.entries()].sort(
			([a], [b]) => Number(b === selected) - Number(a === selected)
		)) {
			const pt = mul(vector(q), q.km),
				p = at(pt);
			if (!visible(p) || blocked(pt) || range > q.km * 65) continue;
			const hot = i === selected || i === hover;
			if (hot) path([at([0, 0, 0]), p], gold, 0.7);
			dotAt(p, hot ? 5 : 3, q.color, 12);
			text([p[0], p[1] - 13], q.name, q.color);
			hits.unshift({ p, i });
		}
	return (x, y) => {
		let best = 11,
			id = -1;
		for (const { p, i } of hits) {
			const dist = Math.hypot(p[0] + w / 2 - x, p[1] + h / 2 - y);
			if (dist < best) {
				id = i;
				best = dist;
			}
		}
		return id;
	};
}

export function catalog52(sw, stars) {
	const targets = stars.filter((q) => /^[a-z]{2}(?:-\d+)?[A-Z][a-zA-Z]{2}$/.test(q.id));
	targets.push({ name: 'Proxima Centauri', id: 'V645 Cen', mag: 11.13 });
	return targets
		.flatMap((q) => {
			const v = sw.fixstar2_ut(',' + q.id, 2451545, 2 | 32 | 16 | 16384 | 2048);
			if (!v || !Number.isFinite(v[0] + v[1])) return [];
			const km = v[2] * AU;
			return km > 2 * LY && km < 100000 * LY ? [{ ...q, lon: v[0], lat: v[1], km }] : [];
		})
		.sort((a, b) => a.km - b.km);
}
