// shadow40.mjs: V40 lunar eclipse geometry on a 2D canvas. No imports, no state between calls.
// Shadow plane units are Moon radii: x to the right as seen from Earth, y up.
// The camera stands on the sunward side: tilt 90 looks along the axis, small tilts look across it.
// The Earth to Moon gap is schematic and stays fixed on screen, so both remain readable at any tilt.
const RAD = Math.PI / 180,
	TAU = Math.PI * 2,
	REACH = 14,
	RAYS = 96;
const num = (v, d) => (Number.isFinite(v) ? v : d);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const ink = (rgb, a = 1) => `rgba(${rgb.map(Math.round).join(',')},${a})`;
const valid = (p) => !!p && Number.isFinite(p.x) && Number.isFinite(p.y);
const noise = (n) => {
	const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
	return v - Math.floor(v);
};
const MARIA = [
	[-0.35, 0.35, 0.34],
	[0.22, 0.38, 0.25],
	[0.42, 0.08, 0.23],
	[-0.5, -0.12, 0.28],
	[-0.12, -0.42, 0.18]
];
const DARK = {
	sky: [
		[20, 29, 66],
		[6, 10, 28]
	],
	star: [255, 240, 208],
	line: [233, 196, 118],
	text: [255, 239, 205],
	sea: [
		[150, 199, 238],
		[48, 96, 160],
		[16, 38, 86]
	],
	land: [246, 212, 140],
	grid: [226, 238, 255],
	halo: [126, 184, 255],
	night: [5, 9, 28],
	ray: [255, 138, 158],
	pen: [176, 156, 206],
	umbra: [
		[112, 34, 34],
		[48, 14, 32]
	],
	lit: [250, 241, 220],
	copper: [172, 70, 44],
	off: [40, 45, 70]
};
const LIGHT = {
	sky: [
		[255, 252, 243],
		[241, 231, 209]
	],
	star: [166, 128, 72],
	line: [140, 95, 38],
	text: [82, 54, 22],
	sea: [
		[255, 248, 226],
		[222, 196, 148],
		[172, 134, 82]
	],
	land: [128, 86, 36],
	grid: [112, 78, 38],
	halo: [226, 180, 98],
	night: [72, 48, 30],
	ray: [190, 70, 92],
	pen: [134, 104, 92],
	umbra: [
		[164, 84, 66],
		[110, 52, 50]
	],
	lit: [255, 249, 232],
	copper: [166, 72, 46],
	off: [142, 124, 104]
};

/** Draws the scene and returns { hit(x, y) }: the nearest contact index within 14 CSS px, or -1. */
export function shadow40(canvas, options = {}) {
	const { dark = true, roll, tilt, land, lat, lng, umbra, penumbra, path, moon, contacts, hover = -1 } = options;
	const W = canvas.clientWidth,
		H = canvas.clientHeight,
		ctx = canvas.getContext('2d');
	if (!ctx || !(W > 0) || !(H > 0)) return { hit: () => -1 };
	const dpr = num(globalThis.devicePixelRatio, 1) || 1;
	const bw = Math.max(1, Math.round(W * dpr)),
		bh = Math.max(1, Math.round(H * dpr));
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, W, H);

	const C = dark ? DARK : LIGHT;
	const t = clamp(num(tilt, 30), 5, 90) * RAD,
		s = Math.sin(t),
		c = Math.cos(t);
	const turn = num(roll, 0) * RAD,
		cr = Math.cos(turn),
		sr = Math.sin(turn);
	const U = Math.max(0.1, num(umbra, 2.7)),
		P = Math.max(U + 0.1, num(penumbra, 4.7));
	// At P1 the Moon's far edge lies P + 2 from the axis, so that radius always fits, at every roll.
	const half = Math.min(H * 0.47, W * 0.3),
		S = half / (P + 2),
		cx = W - half - 6,
		cy = H / 2;
	const R = Math.min(H * 0.36, W * 0.19),
		ex = R + 6,
		ey = cy;
	const spin = (p) => [p.x * cr - p.y * sr, p.x * sr + p.y * cr];
	const place = (p) => {
		const [u, v] = spin(p);
		return [cx + u * s * S, cy - v * S];
	};
	const gradient = (g, stops) => {
		stops.forEach(([o, col]) => g.addColorStop(o, col));
		return g;
	};
	const stroke = (col, width) => {
		ctx.strokeStyle = col;
		ctx.lineWidth = width;
		ctx.stroke();
	};
	const disc = (x, y, r) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
	};
	ctx.lineCap = ctx.lineJoin = 'round';

	// Sky and stars
	ctx.fillStyle = gradient(ctx.createRadialGradient(W * 0.4, cy, 0, W * 0.4, cy, Math.max(W, H) * 0.75), [
		[0, ink(C.sky[0])],
		[1, ink(C.sky[1])]
	]);
	ctx.fillRect(0, 0, W, H);
	for (let i = 0, n = Math.round(clamp((W * H) / 3200, 24, 120)); i < n; i++) {
		disc(noise(i) * W, noise(i + 500) * H, 0.35 + noise(i + 900) * 0.85);
		ctx.fillStyle = ink(C.star, (dark ? 0.25 : 0.12) + noise(i + 1300) * (dark ? 0.6 : 0.22));
		ctx.fill();
	}

	// Shadow plane, the furthest layer: the penumbra cone, then both discs
	ctx.beginPath();
	for (const side of [-1, 1]) {
		ctx.moveTo(ex, ey + side * R);
		ctx.lineTo(cx, cy + side * P * S);
		ctx.lineTo(cx, cy + side * U * S);
		ctx.closePath();
	}
	ctx.fillStyle = ink(C.pen, dark ? 0.07 : 0.09);
	ctx.fill();
	const plane = (r, stops, edge, width) => {
		ctx.beginPath();
		ctx.ellipse(cx, cy, r * S * s, r * S, 0, 0, TAU);
		ctx.save();
		ctx.translate(cx, cy);
		ctx.scale(s, 1);
		ctx.fillStyle = gradient(ctx.createRadialGradient(0, 0, 0, 0, 0, r * S), stops);
		ctx.fill();
		ctx.restore();
		stroke(edge, width);
	};
	plane(
		P,
		[
			[0, ink(C.pen, 0.34)],
			[clamp(U / P), ink(C.pen, 0.24)],
			[1, ink(C.pen, 0.05)]
		],
		ink(C.pen, 0.45),
		0.8
	);
	plane(
		U,
		[
			[0, ink(C.umbra[0], 0.92)],
			[1, ink(C.umbra[1], 0.86)]
		],
		ink(C.ray, 0.8),
		1.1
	);

	// Rays run from the day/night ring to the umbra edge. The far half passes behind the globe.
	const rays = (front) => {
		ctx.beginPath();
		for (let i = 0; i < RAYS; i++) {
			const a = ((i + 0.5) / RAYS) * TAU,
				x = Math.cos(a),
				y = Math.sin(a);
			if (x > 0 !== front) continue;
			ctx.moveTo(ex + R * s * x, ey - R * y);
			ctx.lineTo(cx + U * S * s * x, cy - U * S * y);
		}
		stroke(
			gradient(ctx.createLinearGradient(ex, 0, cx, 0), [
				[0, ink(C.ray, front ? 0.5 : 0.3)],
				[0.6, ink(C.ray, 0.34)],
				[1, ink(C.ray, 0.14)]
			]),
			0.65
		);
	};
	rays(false);

	// Earth: the sublunar point faces the Moon on the right, daylight faces the Sun on the left
	const lat0 = num(lat, 0) * RAD,
		lng0 = num(lng, 0);
	const globe = ([lon, la]) => {
		const p = la * RAD,
			l = (lon - lng0) * RAD,
			k = Math.cos(p) * Math.cos(l);
		const a = Math.sin(lat0) * Math.sin(p) + Math.cos(lat0) * k;
		const n = Math.cos(lat0) * Math.sin(p) - Math.sin(lat0) * k,
			u = -Math.cos(p) * Math.sin(l);
		return [ex + R * (a * c + u * s), ey - R * n, u * c - a * s];
	};
	const trace = (points) => {
		let open = false;
		for (const [x, y, z] of points) {
			if (z > 0) {
				if (open) ctx.lineTo(x, y);
				else ctx.moveTo(x, y);
			}
			open = z > 0;
		}
	};
	disc(ex, ey, R * 1.3);
	ctx.fillStyle = gradient(ctx.createRadialGradient(ex, ey, R * 0.9, ex, ey, R * 1.3), [
		[0, ink(C.halo, 0.5)],
		[0.35, ink(C.halo, 0.18)],
		[1, ink(C.halo, 0)]
	]);
	ctx.fill();
	ctx.save();
	disc(ex, ey, R);
	ctx.clip();
	const glow = ex - R * c * 0.55;
	ctx.fillStyle = gradient(ctx.createRadialGradient(glow, ey - R * 0.2, 0, glow, ey - R * 0.2, R * 1.6), [
		[0, ink(C.sea[0])],
		[0.5, ink(C.sea[1])],
		[1, ink(C.sea[2])]
	]);
	ctx.fillRect(ex - R, ey - R, R * 2, R * 2);
	ctx.beginPath();
	for (let lon = -180; lon < 180; lon += 30) trace(Array.from({ length: 41 }, (_, i) => globe([lon, i * 4 - 80])));
	for (let la = -60; la <= 60; la += 30) trace(Array.from({ length: 91 }, (_, i) => globe([i * 4 - 180, la])));
	stroke(ink(C.grid, 0.26), 0.6);
	const coasts = (land ?? [])
		.filter((l) => l?.length > 1)
		.map((l) => ({ ends: [l[0], l[l.length - 1]], points: l.map(globe) }));
	ctx.fillStyle = ink(C.land, dark ? 0.36 : 0.3);
	for (const {
		ends: [a, b],
		points
	} of coasts) {
		if (points.length < 4 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.01 || !points.some((p) => p[2] > 0)) continue;
		ctx.beginPath();
		points.forEach(([x, y, z], i) => {
			const d = z > 0 ? 1 : R / (Math.hypot(x - ex, y - ey) || 1); // hidden points slide to the limb
			ctx[i ? 'lineTo' : 'moveTo'](ex + (x - ex) * d, ey + (y - ey) * d);
		});
		ctx.fill();
	}
	ctx.beginPath();
	for (const { points } of coasts) trace(points);
	stroke(ink(C.land, 0.95), 0.9);
	ctx.beginPath(); // night, between the terminator and the right limb
	ctx.ellipse(ex, ey, R, R, 0, -Math.PI / 2, Math.PI / 2);
	ctx.ellipse(ex, ey, R * s, R, 0, Math.PI / 2, -Math.PI / 2, true);
	ctx.fillStyle = ink(C.night, dark ? 0.62 : 0.42);
	ctx.fill();
	ctx.restore();
	disc(ex, ey, R);
	stroke(ink(C.halo, 0.9), 1.2);
	rays(true);

	// The Moon's path
	const track = (path ?? []).filter(valid).map(place);
	if (track.length > 1) {
		ctx.beginPath();
		track.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
		stroke(ink(C.line, 0.2), 5);
		stroke(ink(C.line, 0.95), 1.4);
	}

	// Moon: a sphere shaded cell by cell from its real position in the shadow
	if (valid(moon)) {
		const [mx, my] = place(moon),
			[mu, mv] = spin(moon),
			q = Math.max(1, S / 30) / S;
		ctx.save();
		disc(mx, my, S);
		ctx.clip();
		for (let j = -1; j < 1; j += q)
			for (let i = -1; i < 1; i += q) {
				const X = i + q / 2,
					v = -(j + q / 2),
					r = Math.hypot(X, v);
				if (r > 1 + q) continue;
				const z = Math.sqrt(Math.max(0, 1 - r * r)),
					facing = z * s - X * c,
					u = X * s + z * c;
				const d = Math.hypot(mu + u, mv + v),
					deep = clamp((U - d) / 0.12 + 0.5);
				const mare = MARIA.some(([a, b, w]) => Math.hypot(u - a, v - b) < w) ? 0.88 : 1;
				const light = (0.8 + 0.2 * clamp(facing)) * mare;
				const sunny = C.lit.map((n) => n * light * (1 - 0.5 * clamp((P - d) / (P - U))));
				const face = mix(
					sunny,
					C.copper.map((n) => n * light),
					deep
				);
				ctx.fillStyle = `rgb(${mix(C.off, face, clamp(facing * 6))
					.map(Math.round)
					.join(',')})`;
				ctx.fillRect(mx + i * S, my + j * S, q * S + 0.6, q * S + 0.6);
			}
		ctx.restore();
		disc(mx, my, S);
		stroke(ink(C.line, 0.85), 1);
	}

	// Contact marks, then labels that never cover one another
	const marks = (contacts ?? []).map((p) => (valid(p) ? place(p) : null));
	marks.forEach((m, i) => {
		if (!m) return;
		if (i === hover) {
			disc(m[0], m[1], 10);
			ctx.fillStyle = ink(C.line, 0.28);
			ctx.fill();
		}
		disc(m[0], m[1], i === hover ? 5.5 : 3.5);
		ctx.fillStyle = ink(i === hover ? C.line : C.sky[1]);
		ctx.fill();
		stroke(ink(C.line), 1.5);
	});
	ctx.font = '600 11px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	const boxes = [];
	const order = marks.map((_, i) => i).sort((a, b) => (b === hover) - (a === hover) || a - b);
	for (const i of order) {
		const text = String(contacts[i]?.label ?? '');
		if (!marks[i] || !text) continue;
		const w = ctx.measureText(text).width + 4,
			x = clamp(marks[i][0], w / 2 + 2, Math.max(w / 2 + 2, W - w / 2 - 2));
		const y = [-15, 15, -28, 28, -41, 41]
			.map((o) => marks[i][1] + o)
			.find(
				(v) =>
					v > 8 &&
					v < H - 8 &&
					boxes.every((b) => Math.abs(b.x - x) >= (b.w + w) / 2 || Math.abs(b.y - v) >= 13)
			);
		if (y === undefined) continue;
		boxes.push({ x, y, w });
		ctx.strokeStyle = ink(C.sky[1], 0.85);
		ctx.lineWidth = 3;
		ctx.strokeText(text, x, y);
		ctx.fillStyle = ink(i === hover ? C.line : C.text);
		ctx.fillText(text, x, y);
	}

	return {
		hit(x, y) {
			let best = -1,
				reach = REACH;
			marks.forEach((m, i) => {
				const d = m ? Math.hypot(x - m[0], y - m[1]) : Infinity;
				if (d < reach || (best < 0 && d <= reach)) {
					best = i;
					reach = d;
				}
			});
			return best;
		}
	};
}
