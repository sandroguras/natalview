const rad = Math.PI / 180;
const wrap = (x) => ((x % 360) + 360) % 360;
function xyz(lon, lat) {
	const c = Math.cos(lat * rad);
	return [c * Math.cos(lon * rad), c * Math.sin(lon * rad), Math.sin(lat * rad)];
}
function spherical([x, y, z]) {
	return { lon: wrap(Math.atan2(y, x) / rad), lat: Math.atan2(z, Math.hypot(x, y)) / rad };
}
export function transform(matrix, lon, lat) {
	const [x, y, z] = xyz(lon, lat);
	return spherical([0, 1, 2].map((k) => x * matrix.rot[0][k] + y * matrix.rot[1][k] + z * matrix.rot[2][k]));
}
export function frame50(A, jd) {
	const toJ = A.Rotation_ECT_EQJ(jd - 2451545),
		fromJ = A.Rotation_EQJ_ECT(jd - 2451545);
	function region(lon, lat = 0) {
		const p = transform(toJ, lon, lat);
		const { symbol, name } = A.Constellation(p.lon / 15, p.lat);
		return { symbol, name: symbol === 'Ant' ? 'Antlia' : name };
	}
	return { region, fromJ };
}
export function arcs50(region) {
	const arcs = [];
	let last = region(0);
	for (let i = 1; i <= 360; i++) {
		const next = region(i);
		if (next.symbol !== last.symbol) {
			let a = i - 1,
				b = i;
			for (let k = 0; k < 20; k++) {
				const t = (a + b) / 2;
				if (region(t).symbol === last.symbol) a = t;
				else b = t;
			}
			arcs.push({ ...next, start: b });
		}
		last = next;
	}
	return arcs.map((q, i) => ({ ...q, end: arcs[i + 1]?.start ?? arcs[0].start + 360 }));
}
export function atlas50(A, jd, edges) {
	const { region, fromJ } = frame50(A, jd);
	const b1875 = A.CombineRotation(A.Rotation_EQD_EQJ(-45655.74141261017), fromJ);
	const gal = A.CombineRotation(A.Rotation_GAL_EQJ(), fromJ);
	const centers = new Map();
	const lines = edges.map(([a, b, x, y, u, v]) => {
		const n = Math.ceil(Math.max(Math.abs(x - u), Math.abs(y - v)) / 2);
		const path = Array.from({ length: n + 1 }, (_, i) =>
			transform(b1875, x + ((u - x) * i) / n, y + ((v - y) * i) / n)
		);
		for (const symbol of [a, b]) {
			if (!centers.has(symbol)) centers.set(symbol, [0, 0, 0]);
			const sum = centers.get(symbol);
			for (const q of path) xyz(q.lon, q.lat).forEach((z, k) => (sum[k] += z));
		}
		return { a, b, path };
	});
	// Irregular boundaries and the two halves of Serpens can put a centroid outside its region.
	const labels = Array.from(centers, ([symbol, sum]) => {
		const q = spherical(sum);
		for (let r = 0; r <= 90; r += 2) {
			for (let i = 0; i < (r ? 24 : 1); i++) {
				const lat = Math.min(90, Math.max(-90, q.lat + r * Math.sin((i * Math.PI) / 12)));
				const lon = wrap(q.lon + (r * Math.cos((i * Math.PI) / 12)) / Math.max(0.1, Math.cos(q.lat * rad)));
				const match = region(lon, lat);
				if (match.symbol === symbol) return { ...match, lon, lat };
			}
		}
		throw Error('Missing region ' + symbol);
	});
	const galaxy = Array.from({ length: 361 }, (_, i) => transform(gal, i, 0));
	return { lines, labels, galaxy, arcs: arcs50(region) };
}

export function map50(canvas, { atlas, stars, planets, selected, hover, dark, roll, tilt, zoom, center }) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		d = globalThis.devicePixelRatio || 1;
	canvas.width = w * d;
	canvas.height = h * d;
	const c = canvas.getContext('2d');
	c.scale(d, d);
	const origin = center ?? planets[selected],
		active = origin.region;
	const lat = Math.max(-90, Math.min(90, origin.lat + tilt - 47));
	const ca = Math.cos(lat * rad),
		sa = Math.sin(lat * rad),
		scale = Math.min(w, h) * 0.48 * zoom;
	function project(q) {
		const [x, y, z] = xyz(q.lon - origin.lon - roll, q.lat);
		const k = (2 * scale) / Math.max(0.001, 1 + x * ca + z * sa);
		return [w / 2 - k * y, h / 2 - k * (z * ca - x * sa)];
	}
	const gold = dark ? '#ffd790' : '#8a540d',
		ink = dark ? '#d4e2ff' : '#233856',
		accent = dark ? '#ff819d' : '#ad3055';
	function curve(points, color, alpha, width) {
		c.beginPath();
		c.strokeStyle = color;
		c.globalAlpha = alpha;
		c.lineWidth = width;
		let last;
		for (const p of points) {
			const [x, y] = project(p);
			if (!last || Math.hypot(x - last[0], y - last[1]) > scale * 0.5) c.moveTo(x, y);
			else c.lineTo(x, y);
			last = [x, y];
		}
		c.stroke();
		c.globalAlpha = 1;
	}
	for (const width of [60, 35, 13, 1]) curve(atlas.galaxy, ink, width === 1 ? 0.22 : 0.045, width);
	for (let b = -60; b <= 60; b += 30)
		curve(
			Array.from({ length: 181 }, (_, k) => ({ lon: 2 * k, lat: b })),
			b ? ink : gold,
			b ? 0.08 : 0.85,
			b ? 1 : 1.5
		);
	for (let l = 0; l < 360; l += 30)
		curve(
			Array.from({ length: 61 }, (_, k) => ({ lon: l, lat: 2 * k - 60 })),
			ink,
			0.09,
			1
		);
	for (const { a, b, path } of atlas.lines) {
		const selected = a === active || b === active;
		curve(path, selected ? accent : ink, selected ? 0.95 : 0.24, selected ? 1.7 : 0.75);
	}
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	const hits = [],
		boxes = [];
	function text(str, x, y, color, size) {
		c.font = size + 'px Plex, sans-serif';
		const half = c.measureText(str).width / 2;
		if (
			x - half < 1 ||
			x + half > w ||
			y < size ||
			y > h - size ||
			boxes.some((q) => Math.abs(y - q.y) < size + 4 && Math.abs(x - q.x) < half + q.half + 4)
		)
			return;
		boxes.push({ x, y, half });
		c.fillStyle = color;
		c.fillText(str, x, y);
	}
	function dot(x, y, r, color) {
		c.beginPath();
		c.fillStyle = color;
		c.arc(x, y, r, 0, Math.PI * 2);
		c.fill();
	}
	const visible = stars
		.map((q, i) => ({ q, i, xy: project(q) }))
		.filter(({ xy: [x, y] }) => x >= 0 && x < w && y >= 0 && y < h);
	for (const {
		q,
		i,
		xy: [x, y]
	} of visible) {
		const hot = hover === i + 10;
		c.shadowBlur = q.mag < 2 ? 7 : 0;
		c.shadowColor = ink;
		dot(x, y, hot ? 4 : Math.max(0.75, 2.25 - q.mag * 0.37), hot ? gold : ink);
		hits.push({ x, y, i: i + 10 });
	}
	c.shadowBlur = 0;
	const targets = [];
	for (const i of [selected, ...planets.map((_, j) => j).filter((j) => j !== selected)]) {
		const q = planets[i],
			[x, y] = project(q);
		if (x < 0 || x > w || y < 0 || y > h) continue;
		const r = i === selected ? 13 : 10;
		let px = x,
			py = y;
		for (let t = 0; t < 64 && targets.some((a) => Math.hypot(px - a.x, py - a.y) < 25); t++) {
			px = x + Math.cos(t * 2.4) * 6 * Math.sqrt(t + 1);
			py = y + Math.sin(t * 2.4) * 6 * Math.sqrt(t + 1);
		}
		c.strokeStyle = q.color;
		c.lineWidth = 1;
		c.beginPath();
		c.moveTo(x, y);
		c.lineTo(px, py);
		c.stroke();
		dot(x, y, 2, q.color);
		dot(px, py, r + 1.4, i === hover || i === selected ? gold : q.color);
		dot(px, py, r, dark ? '#0f162a' : '#fffaf1');
		c.font = '16px sans-serif';
		c.fillStyle = q.color;
		c.fillText(q.glyph, px, py);
		targets.push({ x: px, y: py, i });
		boxes.push({ x: px, y: py, half: r });
	}
	const label = atlas.labels.find((q) => q.symbol === active);
	if (label) text(origin.name ?? active, ...project(label), accent, 12);
	for (const {
		q,
		xy: [x, y]
	} of visible)
		if (q.mag < 1.8) text(q.name, x, y + 12, ink, 10);
	for (const q of atlas.labels) if (q.symbol !== active) text(q.symbol, ...project(q), ink, 10);
	return (x, y) => {
		let best = -1,
			dist = 15;
		for (const t of targets) {
			const v = Math.hypot(x - t.x, y - t.y);
			if (v < dist) {
				best = t.i;
				dist = v;
			}
		}
		if (best >= 0) return best;
		dist = 9;
		for (const t of hits) {
			const v = Math.hypot(x - t.x, y - t.y);
			if (v < dist) {
				best = t.i;
				dist = v;
			}
		}
		return best;
	};
}
