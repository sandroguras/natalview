// eastDial33.mjs
// World axes: x east, y north, z up. Positive roll turns the scene clockwise seen from above,
// so roll 0 puts north far and east right, and roll 90 puts north right.
const D = Math.PI / 180,
	TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const text = (s) => String(s).replace(/[\uFE0E\uFE0F]/g, '') + '\uFE0E';
const SYMBOLS = '"Noto Sans Symbols 2","Noto Sans Symbols","Apple Symbols","Segoe UI Symbol",serif';
const THEMES = {
	dark: {
		ink: '#e8c987',
		gold: '#ffd777',
		core: '#22335f',
		rim: '#080e22',
		halo: '#080e22',
		elements: ['#f08a6c', '#8fc79a', '#f1d27a', '#7fb2ee']
	},
	light: {
		ink: '#80572a',
		gold: '#a66a12',
		core: '#fffdf6',
		rim: '#eadcc2',
		halo: '#fffaf0',
		elements: ['#c4553a', '#4f8a5b', '#b98a1e', '#3f74b5']
	}
};

export function vector33({ az, alt }, roll = 0) {
	const a = (az + roll) * D,
		h = alt * D;
	return [Math.cos(h) * Math.sin(a), Math.cos(h) * Math.cos(a), Math.sin(h)];
}

// Orthographic unit projection: y points down the screen, depth > 0 faces the viewer.
export function project33([x, y, z], tilt) {
	const t = clamp(tilt, 15, 80) * D,
		s = Math.sin(t),
		c = Math.cos(t);
	return { x, y: -(y * s + z * c), depth: z * s - y * c };
}

// The point `lat` degrees off the belt at whole longitude i, measured on the sphere.
export function ribbon33(belt, i, lat, roll = 0) {
	const at = (k) => vector33(belt[(k + 360) % 360], roll);
	const p = at(i),
		a = at(i - 1),
		b = at(i + 1),
		t = b.map((v, k) => v - a[k]);
	const n = [p[1] * t[2] - p[2] * t[1], p[2] * t[0] - p[0] * t[2], p[0] * t[1] - p[1] * t[0]];
	const len = Math.hypot(...n) || 1,
		c = Math.cos(lat * D),
		s = Math.sin(lat * D);
	return p.map((v, k) => v * c + (n[k] / len) * s);
}

// `compass` is optional, for localized N, E, S, W labels.
export function eastDial33(canvas, options) {
	const { roll, tilt, dark, selected, planets, belt, asc, signs, compass = ['N', 'E', 'S', 'W'] } = options;
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		ctx = canvas.getContext('2d');
	if (!w || !h || !ctx) return () => -1;
	const dpr = globalThis.devicePixelRatio || 1,
		bw = Math.round(w * dpr),
		bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.clearRect(0, 0, w, h);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineCap = ctx.lineJoin = 'round';

	const T = dark ? THEMES.dark : THEMES.light,
		size = Math.min(w, h),
		margin = clamp(size * 0.09, 21, 56);
	const R = Math.max(10, size / 2 - margin),
		cx = w / 2,
		cy = h / 2,
		u = clamp(R / 200, 0.7, 1.6);
	const badge = clamp(R * 0.1, 10, 19),
		label = clamp(R * 0.075, 11, 19),
		signSize = clamp(R * 0.11, 12, 28);
	const pt = (v, scale = 1) => {
		const q = project33(v, tilt);
		return { x: cx + R * scale * q.x, y: cy + R * scale * q.y, depth: q.depth, z: v[2] };
	};
	const stroke = (color, width, alpha) => {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.globalAlpha = alpha;
		ctx.stroke();
	};
	const fill = (color, alpha) => {
		ctx.fillStyle = color;
		ctx.globalAlpha = alpha;
		ctx.fill();
	};
	const disc = (x, y, r) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
	};
	const trace = (points) => points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
	const line = (...points) => {
		ctx.beginPath();
		trace(points);
	};
	const write = (s, x, y, font, color, alpha, outline) => {
		ctx.font = font;
		ctx.globalAlpha = alpha;
		if (outline) {
			ctx.strokeStyle = T.halo;
			ctx.lineWidth = 3 * u;
			ctx.strokeText(s, x, y);
		}
		ctx.fillStyle = color;
		ctx.fillText(s, x, y);
	};

	// Layout first: fixed labels, then AC, planets and finally the zodiac glyphs.
	const taken = [];
	const clearance = (x, y, r) =>
		x < r + 2 || y < r + 2 || x > w - r - 2 || y > h - r - 2
			? -Infinity
			: taken.reduce((m, o) => Math.min(m, Math.hypot(x - o.x, y - o.y) - r - o.r - 2), Infinity);
	const place = (x, y, r) => {
		const outward = Math.atan2(y - cy, x - cx);
		let best = { x: clamp(x, r + 2, w - r - 2), y: clamp(y, r + 2, h - r - 2), r },
			room = -Infinity;
		search: for (let ring = 0; ring <= 8; ring++) {
			for (let k = 0; k < (ring ? 16 : 1); k++) {
				const a = outward + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * (TAU / 16),
					d = ring * r * 1.1;
				const px = x + Math.cos(a) * d,
					py = y + Math.sin(a) * d,
					free = clearance(px, py, r);
				if (free > room) {
					room = free;
					best = { x: px, y: py, r };
				}
				if (free >= 0) break search;
			}
		}
		taken.push(best);
		return best;
	};
	const cardinal = compass.map((s, i) => {
		const p = pt(vector33({ az: i * 90, alt: 0 }, roll), 1 + (margin * 0.57) / R);
		taken.push({ x: p.x, y: p.y, r: label * 0.6 });
		return { s, p };
	});
	const ac = pt(vector33(asc, roll)),
		acLen = Math.hypot(ac.x - cx, ac.y - cy) || 1,
		acGap = label + 6 * u;
	taken.push({ x: ac.x, y: ac.y, r: 6 * u });
	const acLabel = place(ac.x + ((ac.x - cx) / acLen) * acGap, ac.y + ((ac.y - cy) / acLen) * acGap, label * 0.8);
	const bodies = planets.map((planet, index) => {
		const anchor = pt(vector33(planet, roll));
		return { planet, index, anchor, spot: place(anchor.x, anchor.y, badge) };
	});
	const glyphs = signs.map((s, k) => {
		const spots = [0, 8, -8].flatMap((lat) =>
			[15, 11, 19, 7, 23].map((o) => pt(ribbon33(belt, k * 30 + o, lat, roll)))
		);
		const p = spots.find((q) => clearance(q.x, q.y, signSize * 0.5) >= 0) ?? spots[0];
		taken.push({ x: p.x, y: p.y, r: signSize * 0.5 });
		return { s, p };
	});

	// Sphere, horizon plane and altitude/azimuth wireframe.
	const flat = Math.sin(clamp(tilt, 15, 80) * D);
	const horizon = () => {
		ctx.beginPath();
		ctx.ellipse(cx, cy, R, R * flat, 0, 0, TAU);
	};
	const shade = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.05, cx, cy, R);
	shade.addColorStop(0, T.core);
	shade.addColorStop(1, T.rim);
	disc(cx, cy, R);
	fill(shade, 1);
	stroke(T.ink, u, 0.55);
	horizon();
	fill(T.ink, 0.07);
	const wire = [[], [], [], []];
	const mesh = (points) =>
		points.slice(1).forEach((b, i) => {
			const a = points[i];
			wire[(a.z + b.z < 0 ? 2 : 0) + (a.depth + b.depth < 0 ? 1 : 0)].push([a, b]);
		});
	for (const alt of [-60, -30, 30, 60])
		mesh(Array.from({ length: 73 }, (_, i) => pt(vector33({ az: i * 5, alt }, roll))));
	for (let az = 0; az < 360; az += 30)
		mesh(Array.from({ length: 37 }, (_, i) => pt(vector33({ az, alt: i * 5 - 90 }, roll))));
	[0.3, 0.16, 0.12, 0.07].forEach((alpha, i) => {
		ctx.beginPath();
		wire[i].forEach(trace);
		stroke(T.ink, 0.8 * u, alpha);
	});

	// Zodiac ribbon, split into runs by sign, horizon side and sphere side; far runs go first.
	const upper = belt.map((_, i) => pt(ribbon33(belt, i, 4, roll))),
		lower = belt.map((_, i) => pt(ribbon33(belt, i, -4, roll)));
	const mid = belt.map((p) => pt(vector33(p, roll))),
		runs = [];
	for (let i = 0; i < 360; i++) {
		const j = (i + 1) % 360,
			sign = Math.floor(i / 30),
			below = mid[i].z + mid[j].z < 0,
			back = mid[i].depth + mid[j].depth < 0;
		let run = runs.at(-1);
		if (!run || run.sign !== sign || run.below !== below || run.back !== back)
			runs.push((run = { sign, below, back, a: [upper[i]], b: [lower[i]] }));
		run.a.push(upper[j]);
		run.b.push(lower[j]);
	}
	for (const { sign, below, back, a, b } of runs.sort((p, q) => q.back - p.back)) {
		line(...a, ...b.slice().reverse());
		ctx.closePath();
		fill(T.elements[sign % 4], below ? 0.14 : back ? 0.34 : 0.5);
		ctx.beginPath();
		trace(a);
		trace(b);
		stroke(T.ink, u, below ? 0.2 : 0.7);
	}
	for (let i = 0; i < 360; i += 30) {
		line(pt(ribbon33(belt, i, 5, roll)), pt(ribbon33(belt, i, -5, roll)));
		stroke(T.ink, 1.4 * u, mid[i].z < 0 ? 0.3 : 0.95);
	}

	// Glowing horizon and compass.
	for (const [width, alpha] of [
		[12, 0.07],
		[6, 0.15],
		[1.8, 1]
	]) {
		horizon();
		stroke(T.gold, width * u, alpha);
	}
	for (let az = 0; az < 360; az += 10) {
		const v = vector33({ az, alt: 0 }, roll),
			major = az % 90 === 0;
		line(pt(v), pt(v, 1 + (margin * (major ? 0.25 : az % 30 ? 0.1 : 0.18)) / R));
		stroke(T.ink, (major ? 2 : 1) * u, major ? 1 : 0.6);
	}
	for (const { s, p } of cardinal) write(s, p.x, p.y, `600 ${label}px Georgia,serif`, T.ink, 1, true);
	for (const { s, p } of glyphs)
		write(text(s), p.x, p.y, `${signSize}px ${SYMBOLS}`, T.ink, p.z < 0 ? 0.45 : 1, true);

	// Ascendant ray and marker.
	for (const [width, alpha] of [
		[9, 0.12],
		[4, 0.28],
		[1.8, 1]
	]) {
		line({ x: cx, y: cy }, ac);
		stroke(T.gold, width * u, alpha);
	}
	disc(cx, cy, 2.5 * u);
	fill(T.gold, 1);
	for (const [r, alpha] of [
		[13, 0.14],
		[8.5, 0.28],
		[5, 1]
	]) {
		disc(ac.x, ac.y, r * u);
		fill(T.gold, alpha);
	}
	disc(ac.x, ac.y, 2 * u);
	fill('#fffdf0', 1);
	write('AC', acLabel.x, acLabel.y, `700 ${label}px Georgia,serif`, T.gold, 1, true);

	// Planets: a dot marks the true position, with a leader when the badge had to move.
	const order = [...bodies].sort(
		(a, b) => (a.index === selected) - (b.index === selected) || a.anchor.depth - b.anchor.depth
	);
	for (const { planet, anchor, spot } of order) {
		if (Math.hypot(anchor.x - spot.x, anchor.y - spot.y) < 1) continue;
		line(anchor, spot);
		stroke(planet.color, 1.2 * u, anchor.z < 0 ? 0.4 : 0.8);
		disc(anchor.x, anchor.y, 2.6 * u);
		fill(planet.color, anchor.z < 0 ? 0.55 : 1);
	}
	for (const { planet, index, anchor, spot } of order) {
		const on = index === selected,
			alpha = on || anchor.z >= 0 ? 1 : 0.55;
		if (on) {
			disc(spot.x, spot.y, badge + 9 * u);
			fill(planet.color, 0.2);
			disc(spot.x, spot.y, badge + 4 * u);
			stroke(T.gold, 2 * u, 1);
		}
		disc(spot.x, spot.y, badge);
		fill(dark ? '#0b1330' : T.core, 1);
		stroke(planet.color, 1.5 * u, alpha);
		write(
			text(planet.glyph),
			spot.x,
			spot.y,
			`${badge * 1.3}px ${SYMBOLS}`,
			planet.color,
			anchor.z < 0 && !on ? 0.82 : 1
		);
	}
	ctx.globalAlpha = 1;

	const reach = Math.max(22, badge + 4);
	return (x, y) => {
		let found = -1,
			nearest = reach;
		for (const { index, spot } of bodies) {
			const d = Math.hypot(x - spot.x, y - spot.y);
			if (d <= nearest) {
				nearest = d;
				found = index;
			}
		}
		return found;
	};
}
