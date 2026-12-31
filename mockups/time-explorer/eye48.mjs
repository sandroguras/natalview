// eye48.mjs
// NatalView V48: the interactive Eye. Canvas2D only, no imports, deterministic.
// Eye space: u right, v up, w towards the viewer; the zodiac's outer edge has radius 1.
// Positive roll turns the whole eye anticlockwise. Tilt 90 would be exactly face on.
const RAD = Math.PI / 180;
const CORNER = 1.32,
	LID = 1.14,
	FOLD = 1.2;
const R_IN = 0.84,
	R_SIGN = 0.92,
	R_PLANET = 0.7,
	R_PUPIL = 0.56,
	R_CHORD = 0.53;
const FONT = '"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols",sans-serif';
const ASPECT = { 0: '#ffd978', 60: '#55e6c8', 90: '#ff6f86', 120: '#64b5ff', 180: '#c795ff' };

const norm = (d) => ((d % 360) + 360) % 360;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const finite = (x, fallback) => (Number.isFinite(x) ? x : fallback);
const span = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

function noise(i) {
	let h = Math.imul(i + 1, 0x9e3779b1);
	h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
	return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Least-squares circular spacing: keeps zodiac order and moves glyphs as little as possible. */
export function spread48(lons, separation) {
	const n = lons.length;
	if (n < 2) return lons.map(norm);
	const gap = Math.min(separation, (360 / n) * 0.96);
	const order = lons.map((l, i) => ({ l: norm(l), i })).sort((a, b) => a.l - b.l || a.i - b.i);
	let best = lons.map(norm),
		bestCost = Infinity;
	// Some gap is always slack, and cutting the circle there gives the exact optimum.
	for (let cut = 0; cut < n; cut++) {
		const xs = order.map((_, k) => order[(cut + k) % n].l + (cut + k >= n ? 360 : 0));
		const blocks = [];
		xs.forEach((x, k) => {
			blocks.push({ sum: x - k * gap, count: 1 });
			while (blocks.length > 1) {
				const b = blocks[blocks.length - 1],
					a = blocks[blocks.length - 2];
				if (a.sum / a.count <= b.sum / b.count) break;
				a.sum += b.sum;
				a.count += b.count;
				blocks.pop();
			}
		});
		const pos = blocks.flatMap((b) => Array(b.count).fill(b.sum / b.count)).map((x, k) => x + k * gap);
		if (pos[n - 1] - pos[0] > 360 - gap + 1e-6) continue;
		const cost = pos.reduce((sum, x, k) => sum + (x - xs[k]) ** 2, 0);
		if (cost >= bestCost - 1e-9) continue;
		bestCost = cost;
		best = Array(n);
		pos.forEach((x, k) => {
			best[order[(cut + k) % n].i] = norm(x);
		});
	}
	return best;
}

/** Pure layout, shared by drawing, hit testing and tests. */
export function geometry48({ width, height, asc = 0, lons = [], roll = 0, tilt = 70 }) {
	const turn = finite(roll, 0) * RAD,
		t = clamp(finite(tilt, 70), 15, 80) * RAD;
	const cr = Math.cos(turn),
		sr = Math.sin(turn),
		ct = Math.cos(t),
		st = Math.sin(t);
	const rising = norm(finite(asc, 0));
	const raw = (u, v, w = 0) => {
		const x = u * cr - v * sr,
			y = u * sr + v * cr;
		const p = 1 / (1 - 0.2 * (w * st - y * ct));
		return [x * p, -(y * st + w * ct) * p];
	};
	// m runs corner to corner, k from the lower lid (-1) to the upper lid (+1).
	const lidRaw = (m, k) => raw(CORNER * m, k * LID * (1 - m * m), -0.16 * m ** 4);
	const edge = [
		...span(64, (q) => lidRaw(q * 2 - 1, FOLD)),
		...span(64, (q) => lidRaw(q * 2 - 1, -FOLD)),
		...span(72, (q) => raw(Math.cos(q * 2 * Math.PI), Math.sin(q * 2 * Math.PI)))
	];
	const xs = edge.map((p) => p[0]),
		ys = edge.map((p) => p[1]);
	const x0 = Math.min(...xs),
		x1 = Math.max(...xs),
		y0 = Math.min(...ys),
		y1 = Math.max(...ys);
	const scale = Math.max(1, Math.min((width - 16) / (x1 - x0), (height - 16) / (y1 - y0)));
	const place = ([x, y]) => [width / 2 + (x - (x0 + x1) / 2) * scale, height / 2 + (y - (y0 + y1) / 2) * scale];
	const project = (u, v, w = 0) => place(raw(u, v, w));
	const lid = (m, k) => place(lidRaw(m, k));
	// The iris is a shallow bowl: the pupil is flat, so aspect chords stay straight.
	const polar = (lon, r) => {
		const a = (180 + lon - rising) * RAD;
		const w = -0.1 * clamp((R_IN - r) / (R_IN - R_PUPIL), 0, 1);
		return project(r * Math.cos(a), r * Math.sin(a), w);
	};
	const radius = clamp(scale * 0.115, 9, 22);
	const squeeze = Math.max(0.7, st * 0.94);
	const need = (2 * radius + 2) / (2 * R_PLANET * scale * squeeze);
	const separation = Math.min(34, (2 * Math.asin(Math.min(1, need))) / RAD);
	const valid = lons.map((lon, i) => ({ i, lon })).filter((p) => Number.isFinite(p.lon));
	const shown = spread48(
		valid.map((p) => p.lon),
		separation
	);
	const planets = valid.map((p, k) => {
		const [x, y] = polar(shown[k], R_PLANET),
			[tx, ty] = polar(p.lon, R_CHORD);
		return { ...p, shown: shown[k], x, y, tx, ty };
	});
	const hit = (x, y) => {
		let found = -1,
			nearest = Math.max(22, radius + 3);
		for (const p of planets) {
			const d = Math.hypot(p.x - x, p.y - y);
			if (d <= nearest) {
				nearest = d;
				found = p.i;
			}
		}
		return found;
	};
	return { scale, radius, separation, rising, project, lid, polar, planets, hit };
}

const THEMES = {
	dark: {
		halo: ['rgba(38,76,140,.42)', 'rgba(9,20,44,0)'],
		ball: ['#183660', '#071327'],
		iris: ['#0b1c3b', '#17477a', '#0a1a38'],
		band: '#0a1933',
		bandAlt: '#102546',
		bubble: '#081630',
		line: '#e5c46f',
		mesh: '#86b7ee',
		sign: '#ffe29a',
		rose: '#ff86ab',
		pupil: ['#0d1c3c', '#02050e'],
		light: 66
	},
	light: {
		halo: ['rgba(214,184,128,.34)', 'rgba(255,250,238,0)'],
		ball: ['#fffef9', '#eadfc9'],
		iris: ['#d9c49a', '#a9cfd0', '#e6d5b2'],
		band: '#fbf4e4',
		bandAlt: '#f1e5cb',
		bubble: '#fffaf0',
		line: '#94682c',
		mesh: '#a98a58',
		sign: '#70471a',
		rose: '#bd2f61',
		pupil: ['#25304d', '#0a0f1f'],
		light: 38
	}
};

export function eye48(canvas, options = {}) {
	const { dark = false, asc = 0, lons = [], aspects = [], glyphs = [], colors = [], signs = [] } = options;
	const { selected = -1, hover = -1, roll = 0, tilt = 70 } = options;
	const W = canvas.clientWidth,
		H = canvas.clientHeight;
	const ctx = W > 0 && H > 0 ? canvas.getContext('2d') : null;
	if (!ctx) return () => -1;
	const dpr = clamp(finite(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(W * dpr),
		bh = Math.round(H * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;

	const c = dark ? THEMES.dark : THEMES.light;
	const g = geometry48({ width: W, height: H, asc, lons, roll, tilt });
	const { scale: S, polar, lid, project, planets } = g;
	const byIndex = new Map(planets.map((p) => [p.i, p]));
	const focus = byIndex.has(hover) ? hover : byIndex.has(selected) ? selected : -1;
	const links = aspects.filter((a) => a.a !== a.b && byIndex.has(a.a) && byIndex.has(a.b));
	const related = new Set([focus]);
	for (const a of links) {
		if (a.a === focus) related.add(a.b);
		if (a.b === focus) related.add(a.a);
	}
	const fine = clamp(S / 180, 0.6, 1.25);

	const trace = (points, close) => {
		ctx.beginPath();
		points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
		if (close) ctx.closePath();
	};
	const paint = (color, alpha, width, glow = 0) => {
		ctx.strokeStyle = color;
		ctx.globalAlpha = alpha;
		ctx.lineWidth = width;
		ctx.shadowColor = color;
		ctx.shadowBlur = glow * dpr;
		ctx.stroke();
		ctx.shadowBlur = 0;
	};
	const line = (points, color, alpha, width, glow = 0, close = false) => {
		trace(points, close);
		paint(color, alpha, width, glow);
	};
	const fill = (points, style, alpha = 1) => {
		trace(points, true);
		ctx.globalAlpha = alpha;
		ctx.fillStyle = style;
		ctx.fill();
	};
	const dot = (x, y, r, color, alpha = 1) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.globalAlpha = alpha;
		ctx.fillStyle = color;
		ctx.fill();
	};
	const radial = ([x, y], r, stops) => {
		const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
		stops.forEach((color, i) => gradient.addColorStop(i / (stops.length - 1), color));
		return gradient;
	};
	const text = (value, x, y, size, color, alpha = 1, weight = 400) => {
		const raw = String(value ?? '').replace(/[\uFE0E\uFE0F]/g, '');
		if (!raw) return;
		const symbol = [...raw].length === 1 && raw.codePointAt(0) >= 0x2190;
		ctx.font = `${weight} ${size}px ${FONT}`;
		ctx.globalAlpha = alpha;
		ctx.fillStyle = color;
		ctx.fillText(symbol ? `${raw}\uFE0E` : raw, x, y);
	};
	const ring = (r) => span(120, (q) => polar(q * 360, r)).slice(0, -1);

	ctx.save();
	ctx.setTransform(bw / W, 0, 0, bh / H, 0, 0);
	ctx.globalAlpha = 1;
	ctx.shadowBlur = 0;
	ctx.clearRect(0, 0, W, H);
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	const centre = project(0, 0);
	ctx.fillStyle = radial(centre, Math.max(W, H) * 0.56, c.halo);
	ctx.fillRect(0, 0, W, H);

	// Eyeball, its converging latitudes and bowed cross-lines, then the lid folds.
	const upper = span(80, (q) => lid(q * 2 - 1, 1)),
		lower = span(80, (q) => lid(q * 2 - 1, -1));
	fill([...upper, ...[...lower].reverse()], radial(centre, S * 1.35, c.ball));
	for (let i = -11; i <= 11; i++) {
		line(
			span(56, (q) => lid(q * 2 - 1, i / 12)),
			c.mesh,
			i % 3 ? 0.22 : 0.42,
			0.65 * fine
		);
	}
	for (let i = -17; i <= 17; i++) {
		const m = Math.sin((i / 18) * 90 * RAD);
		line(
			span(28, (q) => {
				const k = q * 2 - 1;
				return lid(m * (1 - 0.1 * k * k), k);
			}),
			c.mesh,
			i % 3 ? 0.18 : 0.34,
			0.6 * fine
		);
	}
	for (let i = 1; i <= 5; i++) {
		const k = 1 + ((FOLD - 1) * i) / 5;
		line(
			span(64, (q) => lid(q * 2 - 1, k)),
			c.line,
			0.62 - i * 0.09,
			0.85 * fine
		);
		line(
			span(64, (q) => lid(q * 2 - 1, -k)),
			c.line,
			0.42 - i * 0.065,
			0.7 * fine
		);
	}
	line(upper, c.line, 1, 2.1 * fine, dark ? 12 : 3);
	line(lower, c.line, 0.85, 1.5 * fine, dark ? 8 : 2);

	// Iridescent iris: a soft base, individually varied filaments and a scalloped collarette.
	fill(ring(1.025), c.band);
	fill(ring(R_IN), radial(polar(0, 0), S * R_IN, [c.iris[0], c.iris[0], c.iris[1], c.iris[2]]));
	const filaments = S < 110 ? 150 : 240;
	for (let i = 0; i < filaments; i++) {
		const a = g.rising + ((i + noise(i) * 0.8) * 360) / filaments;
		const end = R_IN - 0.012 - noise(i + 700) * 0.09,
			bend = (noise(i + 1400) - 0.5) * 7;
		const hue = 218 + 54 * Math.sin((2 * i * 2 * Math.PI) / filaments + noise(i + 90) * 0.7);
		const color = i % 9 === 0 ? c.line : `hsl(${hue.toFixed(1)},72%,${c.light}%)`;
		line(
			span(4, (q) => polar(a + bend * Math.sin(q * Math.PI), R_PUPIL + (end - R_PUPIL) * q)),
			color,
			0.28 + noise(i + 2100) * 0.42,
			(0.5 + noise(i + 2800) * 0.65) * fine
		);
	}
	line(
		span(180, (q) => polar(g.rising + q * 360, 0.62 + 0.012 * Math.sin(q * 48 * Math.PI))),
		c.line,
		0.5,
		0.75 * fine
	);

	// Twelve equal signs, five-degree ticks and the rising sign in rose.
	const risingSign = Math.floor(g.rising / 30) % 12;
	const signSize = clamp(S * 0.125, 10, 26);
	for (let s = 0; s < 12; s++) {
		const rose = s === risingSign;
		const sector = [...span(10, (q) => polar((s + q) * 30, 1)), ...span(10, (q) => polar((s + 1 - q) * 30, R_IN))];
		fill(sector, s % 2 ? c.bandAlt : c.band);
		if (rose) fill(sector, c.rose, dark ? 0.25 : 0.16);
		line([polar(s * 30, R_IN), polar(s * 30, 1)], c.line, 0.65, 0.8 * fine);
		for (let d = 5; d < 30; d += 5) {
			line([polar(s * 30 + d, R_IN), polar(s * 30 + d, R_IN + 0.018)], c.line, 0.55, 0.6 * fine);
		}
		const [x, y] = polar(s * 30 + 15, R_SIGN);
		text(signs[s], x, y, signSize, rose ? c.rose : c.sign, 1, 600);
	}
	line(ring(R_IN), c.line, 0.8, 0.9 * fine, 0, true);
	line(ring(1), c.line, 1, 1.5 * fine, dark ? 8 : 2, true);
	line(ring(1.025), c.line, 0.45, 0.6 * fine, 0, true);
	line(
		span(12, (q) => polar((risingSign + q) * 30, 1)),
		c.rose,
		1,
		2.2 * fine,
		dark ? 8 : 2
	);

	// Dark pupil with aspect chords between true, unspaced longitudes.
	fill(ring(R_PUPIL), radial(polar(0, 0), S * R_PUPIL, c.pupil));
	line(ring(R_PUPIL), c.line, 0.9, 1.1 * fine, dark ? 6 : 1, true);
	const touches = (a) => a.a === focus || a.b === focus;
	for (const a of [...links].sort((p, q) => Number(touches(p)) - Number(touches(q)))) {
		const p = byIndex.get(a.a),
			q = byIndex.get(a.b),
			on = touches(a);
		const strength = clamp(1 - finite(a.orb, 0) / 9, 0.15, 1);
		const alpha = focus < 0 ? 0.35 + 0.55 * strength : on ? 1 : 0.12;
		const width = (on ? 1.8 + strength : 0.7 + strength * 0.65) * fine;
		ctx.beginPath();
		ctx.moveTo(p.tx, p.ty);
		if (a.angle === 0) {
			// A small inward bow keeps a tight conjunction visible.
			const mid = p.lon + (norm(q.lon - p.lon + 180) - 180) / 2;
			ctx.quadraticCurveTo(...polar(mid, R_CHORD - 0.11), q.tx, q.ty);
		} else ctx.lineTo(q.tx, q.ty);
		paint(ASPECT[a.angle] ?? '#dce7ff', alpha, width, on ? 9 : 2);
	}
	// Corneal reflection, kept at the pupil's rim so it never hides a chord.
	line(
		span(20, (q) => {
			const a = (112 + q * 38) * RAD;
			return project(0.545 * Math.cos(a), 0.545 * Math.sin(a), -0.1);
		}),
		'#ffffff',
		0.55,
		1.8 * fine,
		5
	);

	// The Ascendant ray ends exactly at the left corner of the eye.
	line([polar(g.rising, R_PUPIL), polar(g.rising, R_IN)], c.rose, 0.55, 1 * fine);
	line(
		[polar(g.rising, R_IN), polar(g.rising, 1), ...span(10, (q) => lid(-(1 + (CORNER - 1) * q) / CORNER, 0))],
		c.rose,
		1,
		1.8 * fine,
		dark ? 9 : 2
	);
	dot(...lid(-1, 0), 2.6 * fine + 0.6, c.rose);
	const [ax, ay] = lid(-1.16 / CORNER, 0),
		pill = clamp(S * 0.055, 6, 10);
	ctx.beginPath();
	ctx.arc(ax - pill * 0.55, ay, pill, Math.PI / 2, Math.PI * 1.5);
	ctx.arc(ax + pill * 0.55, ay, pill, -Math.PI / 2, Math.PI / 2);
	ctx.closePath();
	ctx.globalAlpha = 1;
	ctx.fillStyle = c.bubble;
	ctx.fill();
	paint(c.rose, 1, 1);
	text('AC', ax, ay + 0.5, pill * 1.4, c.rose, 1, 700);

	// Leaders join each spaced glyph to its exact place; the focused planet is drawn last.
	const rank = (p) => (p.i === focus ? 2 : p.i === selected ? 1 : 0);
	for (const p of [...planets].sort((a, b) => rank(a) - rank(b))) {
		const color = colors[p.i] ?? c.line,
			active = p.i === focus,
			chosen = p.i === selected;
		const alpha = focus < 0 || related.has(p.i) || chosen ? 1 : 0.5;
		const r = g.radius * (active || chosen ? 1.08 : 1);
		line(
			[polar(p.lon, R_IN + 0.02), polar(p.lon, R_IN - 0.025), [p.x, p.y], [p.tx, p.ty]],
			color,
			alpha * 0.8,
			0.9 * fine
		);
		dot(p.tx, p.ty, active ? 3 : 2, color, alpha);
		dot(p.x, p.y, r, c.bubble);
		if (chosen) dot(p.x, p.y, r, color);
		ctx.beginPath();
		ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
		paint(color, alpha, active || chosen ? 2 : 1.1, active ? 12 : 0);
		text(glyphs[p.i], p.x, p.y + 0.5, r * 1.35, chosen ? c.bubble : color, alpha, 600);
	}
	ctx.restore();
	return g.hit;
}
