// threads64.mjs: Canvas2D renderer for V64 Correspondences.
// Row 6 joins 1..n² in the classical planetary squares. These number paths are not Agrippa's engraved characters.
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const noise = (n) => {
	const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
	return v - Math.floor(v);
};
const tint = (hex, a) => {
	const n = parseInt(hex.slice(1), 16);
	return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

const DARK = {
	bg: ['#070b24', '#141c4a', '#080b20'],
	ink: '#e8c977',
	text: '#fff0c9',
	panel: '#0b1130',
	cols: ['#ad9fe6', '#74abff', '#ff7a6b', '#ffd25e', '#72dda1', '#62d6dc', '#dfe6f7']
};
const LIGHT = {
	bg: ['#fbf5e6', '#f4e9d0', '#ecdcbb'],
	ink: '#7c5525',
	text: '#432c11',
	panel: '#fffaf0',
	cols: ['#574b8c', '#2459a6', '#ac3226', '#996300', '#2c7a4c', '#14747c', '#59647a']
};
const SURFACE = [
	['#f4dfae', '#a77f43'],
	['#f6e3c9', '#a5653a'],
	['#f5a274', '#87301d'],
	['#fff6bd', '#ee8a14'],
	['#fdf0ca', '#ba843a'],
	['#ddd7cd', '#6a625b'],
	['#faf8f1', '#868996']
];
const DAYS = ['Sa', 'Th', 'Tu', 'Su', 'Fr', 'We', 'Mo'];
const METALS = ['Pb', 'Sn', 'Fe', 'Au', 'Cu', 'Hg', 'Ag'];
const HOMES = [[9, 10], [8, 11], [0, 7], [4], [1, 6], [2, 5], [3]];
const TAROT = ['XXI', 'X', 'XVI', 'XIX', 'III', 'I', 'II'];

// Glyph strokes in a unit box: M move, L line, Q quadratic, O circle (x y radius).
const parse = (source) => {
	const ops = [];
	for (const token of source.match(/[MLQO]|-?\d*\.?\d+/g)) {
		if (/[MLQO]/.test(token)) ops.push([token]);
		else ops.at(-1).push(Number(token));
	}
	return ops;
};
const M_STEM = 'M-.85 -.7 Q-.6 -.8 -.6 -.4 L-.6 .6 M-.6 -.4 Q-.4 -.9 -.15 -.5 L-.15 .6 M-.15 -.4 Q.05 -.9 .3 -.5 ';
const SIGNS = [
	'M-.85 -.3 Q-.85 -.85 -.45 -.85 Q0 -.85 0 .9 Q0 -.85 .45 -.85 Q.85 -.85 .85 -.3',
	'O0 .35 .5 M-.75 -.85 Q-.6 -.15 0 -.15 Q.6 -.15 .75 -.85',
	'M-.7 -.85 Q0 -.5 .7 -.85 M-.7 .85 Q0 .5 .7 .85 M-.3 -.68 L-.3 .68 M.3 -.68 L.3 .68',
	'O-.5 -.25 .25 M-.72 -.38 Q-.1 -.95 .8 -.5 O.5 .25 .25 M.72 .38 Q.1 .95 -.8 .5',
	'O-.45 .2 .28 M-.25 0 Q-.6 -.85 .05 -.85 Q.7 -.85 .4 -.1 Q.1 .75 .45 .8 Q.7 .85 .8 .55',
	`${M_STEM}L.3 .5 Q.3 .8 .7 .95 M.3 -.2 Q.85 -.5 .8 0 Q.7 .5 .05 .9`,
	'M-.85 .7 L.85 .7 M-.85 .25 L-.3 .25 Q-.65 -.1 -.5 -.4 Q-.3 -.8 0 -.8 Q.3 -.8 .5 -.4 Q.65 -.1 .3 .25 L.85 .25',
	`${M_STEM}L.3 .5 Q.35 .85 .85 .6 M.6 .4 L.88 .58 L.7 .85`,
	'M-.75 .8 L.75 -.8 M.1 -.8 L.75 -.8 L.75 -.15 M-.6 -.1 L.1 .6',
	'M-.85 -.7 Q-.5 -.8 -.45 -.2 L-.4 .5 M-.45 -.2 Q-.3 -.85 .05 -.7 Q.25 -.5 .15 .2 Q.1 .9 -.25 .9 O.48 .35 .3',
	'M-.85 -.15 L-.45 -.5 L-.15 -.15 L.2 -.5 L.5 -.15 L.85 -.5 M-.85 .45 L-.45 .1 L-.15 .45 L.2 .1 L.5 .45 L.85 .1',
	'M-.7 -.85 Q-.05 0 -.7 .85 M.7 -.85 Q.05 0 .7 .85 M-.65 0 L.65 0'
].map(parse);
const PLANETS = [
	'M-.35 -.9 L-.35 .5 M-.7 -.6 L.05 -.6 M-.35 -.05 Q.1 -.5 .4 -.1 Q.6 .25 .25 .55 Q.1 .8 .45 .9',
	'M-.65 -.55 Q-.4 -.95 -.1 -.75 Q.35 -.3 -.7 .35 L.75 .35 M.4 -.8 L.4 .9',
	'O-.2 .25 .55 M.2 -.15 L.8 -.8 M.3 -.8 L.8 -.8 L.8 -.3',
	'O0 0 .78 O0 0 .1',
	'O0 -.35 .5 M0 .15 L0 .95 M-.4 .55 L.4 .55',
	'O0 -.15 .42 M0 .27 L0 .95 M-.35 .62 L.35 .62 M-.45 -.95 Q-.4 -.57 0 -.57 Q.4 -.57 .45 -.95',
	'M.35 -.85 Q-.75 -.75 -.75 0 Q-.75 .75 .35 .85 Q-.2 .5 -.2 0 Q-.2 -.5 .35 -.85'
].map(parse);

const EVEN = {
	4: [4, 14, 15, 1, 9, 7, 6, 12, 5, 11, 10, 8, 16, 2, 3, 13],
	6: [
		6, 32, 3, 34, 35, 1, 7, 11, 27, 28, 8, 30, 19, 14, 16, 15, 23, 24, 18, 20, 22, 21, 17, 13, 25, 29, 10, 9, 26,
		12, 36, 5, 33, 4, 2, 31
	],
	8: [
		8, 58, 59, 5, 4, 62, 63, 1, 49, 15, 14, 52, 53, 11, 10, 56, 41, 23, 22, 44, 45, 19, 18, 48, 32, 34, 35, 29, 28,
		38, 39, 25, 40, 26, 27, 37, 36, 30, 31, 33, 17, 47, 46, 20, 21, 43, 42, 24, 9, 55, 54, 12, 13, 51, 50, 16, 64,
		2, 3, 61, 60, 6, 7, 57
	]
};
/** Classical planetary square of order 3 (Saturn) to 9 (Moon), row by row. */
export function square64(n) {
	if (EVEN[n]) return [...EVEN[n]];
	const cells = Array(n * n).fill(0);
	let row = (n + 1) / 2;
	let col = (n - 1) / 2;
	for (let v = 1; v <= n * n; v++) {
		cells[row * n + col] = v;
		if (v % n === 0) row = (row + 2) % n;
		else [row, col] = [(row + 1) % n, (col + 1) % n];
	}
	return cells;
}
const SQUARES = [3, 4, 5, 6, 7, 8, 9].map(square64);
const SEALS = SQUARES.map((cells, i) => {
	const n = i + 3;
	const path = [];
	cells.forEach((v, k) => {
		path[v - 1] = [(((k % n) + 0.5) / n) * 1.8 - 0.9, ((Math.floor(k / n) + 0.5) / n) * 1.8 - 0.9];
	});
	return path;
});

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit3 = (a) => a.map((v) => v / Math.hypot(...a));
function solid(vertices) {
	const [ca, sa, cb, sb] = [Math.cos(0.48), Math.sin(0.48), Math.cos(0.62), Math.sin(0.62)];
	const points = vertices.map((v) => {
		const [x, y, z] = unit3(v);
		const depth = z * cb - x * sb;
		return [x * cb + z * sb, y * ca - depth * sa, y * sa + depth * ca];
	});
	const faces = new Map();
	for (let i = 0; i < points.length; i++) {
		for (let j = i + 1; j < points.length; j++) {
			for (let k = j + 1; k < points.length; k++) {
				let normal = unit3(cross3(sub3(points[j], points[i]), sub3(points[k], points[i])));
				if (dot3(normal, points[i]) < 0) normal = normal.map((v) => -v);
				const d = dot3(normal, points[i]);
				if (points.some((p) => dot3(normal, p) > d + 1e-6)) continue;
				const ids = points.flatMap((p, id) => (Math.abs(dot3(normal, p) - d) < 1e-6 ? [id] : []));
				if (faces.has(ids.join())) continue;
				const middle = normal.map((v) => v * d);
				const axis = unit3(sub3(points[ids[0]], middle));
				const side = cross3(normal, axis);
				const angle = (id) =>
					Math.atan2(dot3(sub3(points[id], middle), side), dot3(sub3(points[id], middle), axis));
				faces.set(ids.join(), {
					points: ids.sort((a, b) => angle(a) - angle(b)).map((id) => points[id]),
					front: normal[2] > 0,
					light: Math.max(0, dot3(normal, unit3([-0.5, -0.7, 0.6])))
				});
			}
		}
	}
	return [...faces.values()].sort((a, b) => a.front - b.front);
}
const PHI = (1 + Math.sqrt(5)) / 2;
const SIGN = [-1, 1];
const CUBE = SIGN.flatMap((x) => SIGN.flatMap((y) => SIGN.map((z) => [x, y, z])));
const cyclic = (a, b) =>
	SIGN.flatMap((s) =>
		SIGN.flatMap((t) => [
			[0, s * a, t * b],
			[s * a, t * b, 0],
			[t * b, 0, s * a]
		])
	);
const SOLIDS = {
	0: solid(CUBE),
	1: solid([
		[1, 1, 1],
		[1, -1, -1],
		[-1, 1, -1],
		[-1, -1, 1]
	]),
	2: solid([...CUBE, ...cyclic(1 / PHI, PHI)]),
	4: solid(cyclic(1, PHI)),
	5: solid(
		SIGN.flatMap((s) => [
			[s, 0, 0],
			[0, s, 0],
			[0, 0, s]
		])
	)
};

/** Shared geometry for drawing and hit testing, in CSS pixels. */
export function layout64(w, h) {
	const cx = w / 2;
	const top = h * 0.165;
	const bottom = h * 0.665;
	const rows = [top];
	for (let r = 0; r < 7; r++) rows.push(rows[r] + ((bottom - top) * (1.15 - r * 0.05)) / 7);
	const half = (y) => w * (0.48 - (0.13 * (y - top)) / (bottom - top));
	const xAt = (u, y) => cx + ((u / 7) * 2 - 1) * half(y);
	const rx = Math.min(w * 0.4, h * 0.62);
	const ry = Math.min(h * 0.1, rx * 0.42);
	const cy = h * 0.875;
	const planet = Math.min((w * 0.96) / 7 / 3, h * 0.042);
	const point = clamp(ry * 0.14, 4.5, 11);
	const onWheel = (degrees, k) => [cx - Math.cos(degrees * RAD) * rx * k, cy + Math.sin(degrees * RAD) * ry * k];
	return {
		w,
		h,
		cx,
		cy,
		rx,
		ry,
		top,
		bottom,
		rows,
		planet,
		point,
		xAt,
		onWheel,
		reach: Math.max(16, point * 1.7),
		head: (col) => ({ x: xAt(col + 0.5, top), y: h * 0.06 }),
		cell(row, col) {
			const y = (rows[row] + rows[row + 1]) / 2;
			const width = xAt(col + 1, y) - xAt(col, y);
			return { x: xAt(col + 0.5, y), y, r: Math.min(width, rows[row + 1] - rows[row]) * 0.39 };
		},
		// Close planets are spread for legibility. The rim leader keeps the true degree.
		points(longitudes, asc) {
			const base = Number.isFinite(asc) ? asc : 0;
			const list = Array.from({ length: 7 }, (_, col) => col)
				.filter((col) => Number.isFinite(longitudes[col]))
				.map((col) => {
					const truth = (((longitudes[col] - base) % 360) + 360) % 360;
					return { col, truth, shown: truth };
				})
				.sort((a, b) => a.truth - b.truth);
			const gap = (i) => list[(i + 1) % list.length].shown - list[i].shown + (i === list.length - 1 ? 360 : 0);
			const crowded = new Set();
			for (let pass = 0; pass < 200 && list.length > 1; pass++) {
				for (let i = 0; i < list.length; i++) {
					const push = (24 - gap(i)) / 2;
					if (push <= 0.001) continue;
					const next = (i + 1) % list.length;
					list[i].shown -= push;
					list[next].shown += push;
					crowded.add(i).add(next);
				}
			}
			const result = Array(7).fill(null);
			list.forEach(({ col, truth, shown }, i) => {
				const [x, y] = onWheel(shown, crowded.has(i) && i % 2 ? 0.44 : 0.62);
				result[col] = { x, y, rim: onWheel(truth, 0.76) };
			});
			return result;
		}
	};
}

function trace(g, ops, x, y, s) {
	g.beginPath();
	for (const [op, a, b, c, d] of ops) {
		if (op === 'M') g.moveTo(x + a * s, y + b * s);
		else if (op === 'L') g.lineTo(x + a * s, y + b * s);
		else if (op === 'Q') g.quadraticCurveTo(x + a * s, y + b * s, x + c * s, y + d * s);
		else {
			g.moveTo(x + (a + c) * s, y + b * s);
			g.arc(x + a * s, y + b * s, c * s, 0, TAU);
		}
	}
}

function pen(g, x, y, r, glow) {
	const alpha = (value, draw) => {
		const before = g.globalAlpha;
		g.globalAlpha = before * value;
		draw();
		g.globalAlpha = before;
	};
	const paint = (fill) => {
		if (fill && !glow) alpha(fill, () => g.fill());
		g.stroke();
	};
	return {
		glow,
		alpha,
		poly(points, closed = false, fill = 0) {
			g.beginPath();
			points.forEach(([a, b], i) => (i ? g.lineTo(x + a * r, y + b * r) : g.moveTo(x + a * r, y + b * r)));
			if (closed) g.closePath();
			paint(fill);
		},
		oval(a, b, rx, ry = rx, fill = 0) {
			g.beginPath();
			g.ellipse(x + a * r, y + b * r, rx * r, ry * r, 0, 0, TAU);
			paint(fill);
		},
		dot(a, b, q) {
			if (glow) return;
			g.beginPath();
			g.arc(x + a * r, y + b * r, q * r, 0, TAU);
			g.fill();
		},
		rays(a, b, from, to, n, turn = 0) {
			g.beginPath();
			for (let i = 0; i < n; i++) {
				const t = turn + (i / n) * TAU;
				const end = i % 2 ? from + (to - from) * 0.6 : to;
				g.moveTo(x + (a + Math.cos(t) * from) * r, y + (b + Math.sin(t) * from) * r);
				g.lineTo(x + (a + Math.cos(t) * end) * r, y + (b + Math.sin(t) * end) * r);
			}
			g.stroke();
		},
		glyph(ops, a, b, s, fill = 0) {
			trace(g, ops, x + a * r, y + b * r, s * r);
			paint(fill);
		},
		text(value, a, b, size) {
			if (glow) return;
			g.font = `600 ${(size * r).toFixed(2)}px Georgia, "Times New Roman", serif`;
			g.fillText(value, x + a * r, y + b * r);
		}
	};
}

function luminous(g, x, y, r, color, lit, draw) {
	g.save();
	g.strokeStyle = color;
	g.fillStyle = color;
	g.lineCap = 'round';
	g.lineJoin = 'round';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	const alpha = g.globalAlpha;
	const line = clamp(r * 0.05, 0.65, 1.6);
	g.globalAlpha = alpha * (lit ? 0.32 : 0.13);
	g.lineWidth = line * (lit ? 5 : 3.5);
	draw(pen(g, x, y, r, true));
	g.globalAlpha = alpha;
	g.lineWidth = line;
	draw(pen(g, x, y, r, false));
	g.restore();
}

function shapeIcon(p, col) {
	if (col === 3) {
		p.oval(0, 0, 0.5, 0.5, 0.35);
		p.oval(0, 0, 0.36);
		p.dot(0, 0, 0.1);
		p.rays(0, 0, 0.6, 0.98, 24);
	} else if (col === 6) {
		p.glyph(PLANETS[6], 0.12, 0, 1.08, 0.35);
		p.rays(0.5, -0.12, 0.03, 0.26, 8);
		p.dot(0.66, 0.45, 0.05);
	} else {
		for (const face of SOLIDS[col]) {
			if (face.front) p.poly(face.points, true, 0.08 + face.light * 0.42);
			else p.alpha(0.25, () => p.poly(face.points, true));
		}
	}
}

function dayIcon(p, col) {
	const at = (i, k) => [Math.sin((i / 7) * TAU) * k, -Math.cos((i / 7) * TAU) * k];
	// Planets in Chaldean order around a {7/3} star: following its line gives the days of the week.
	p.alpha(0.38, () => {
		p.oval(0, 0, 0.94);
		p.poly(
			Array.from({ length: 7 }, (_, i) => at((i * 3) % 7, 0.94)),
			true
		);
	});
	for (let i = 0; i < 7; i++) p.dot(...at(i, 0.94), i === col ? 0.15 : 0.055);
	p.text(DAYS[col], 0, 0.04, 0.82);
}

function metalIcon(p, col) {
	if (col === 5) {
		p.oval(-0.08, 0.68, 0.62, 0.2, 0.35);
		p.oval(0.72, 0.42, 0.13, 0.13, 0.4);
		p.oval(-0.78, 0.36, 0.08, 0.08, 0.4);
	} else {
		p.poly(
			[
				[-0.72, 0.52],
				[0.5, 0.52],
				[0.72, 0.92],
				[-0.92, 0.92]
			],
			true,
			0.35
		);
		p.poly(
			[
				[0.5, 0.52],
				[0.76, 0.38],
				[0.95, 0.74],
				[0.72, 0.92]
			],
			true,
			0.18
		);
		p.poly([
			[-0.72, 0.52],
			[-0.46, 0.38],
			[0.76, 0.38]
		]);
		for (let i = 0; i <= col; i++) p.dot(-0.5 + i * 0.14, 0.73, 0.035);
	}
	p.text(METALS[col], 0, -0.3, 1.05);
}

function homeIcon(p, col) {
	const homes = HOMES[col];
	p.alpha(0.4, () => {
		p.poly(
			[
				[-0.98, 0.9],
				[-0.98, -0.45],
				[0, -0.98],
				[0.98, -0.45],
				[0.98, 0.9]
			],
			true,
			0.12
		);
		if (homes.length === 2)
			p.poly([
				[0, -0.4],
				[0, 0.72]
			]);
	});
	if (homes.length === 1) p.glyph(SIGNS[homes[0]], 0, 0.12, 0.6);
	else homes.forEach((sign, i) => p.glyph(SIGNS[sign], i ? 0.5 : -0.5, 0.16, 0.38));
}

const VIGNETTES = [
	(p) => {
		p.oval(0, -0.25, 0.3, 0.44, 0.15);
		p.oval(0, -0.25, 0.22, 0.35);
		p.poly([
			[0, -0.45],
			[0, -0.18],
			[-0.1, 0.02],
			[0, -0.18],
			[0.1, 0.02]
		]);
		for (const x of [-0.45, 0.45]) for (const y of [-0.74, 0.24]) p.dot(x, y, 0.055);
	},
	(p) => {
		p.oval(0, -0.25, 0.43, 0.43, 0.15);
		p.oval(0, -0.25, 0.29);
		p.rays(0, -0.25, 0.08, 0.43, 8);
		p.dot(0, -0.25, 0.08);
	},
	(p) => {
		p.poly(
			[
				[-0.22, 0.27],
				[-0.18, -0.4],
				[-0.28, -0.4],
				[-0.28, -0.56],
				[0.2, -0.56],
				[0.2, -0.4],
				[0.12, -0.4],
				[0.18, 0.27]
			],
			true,
			0.25
		);
		p.poly([
			[0.46, -0.82],
			[0.2, -0.64],
			[0.32, -0.6],
			[0.06, -0.36]
		]);
		p.poly([
			[-0.04, -0.2],
			[-0.04, -0.06]
		]);
	},
	(p) => {
		p.oval(0, -0.25, 0.2, 0.2, 0.45);
		p.rays(0, -0.25, 0.27, 0.5, 16);
	},
	(p) => {
		p.poly(
			[
				[-0.4, 0.1],
				[-0.46, -0.45],
				[-0.2, -0.2],
				[0, -0.62],
				[0.2, -0.2],
				[0.46, -0.45],
				[0.4, 0.1]
			],
			true,
			0.28
		);
		for (const [x, y] of [
			[-0.46, -0.55],
			[0, -0.73],
			[0.46, -0.55]
		])
			p.dot(x, y, 0.06);
		p.poly([
			[-0.38, 0.23],
			[0.38, 0.23]
		]);
	},
	(p) => {
		p.oval(-0.19, -0.65, 0.18, 0.11);
		p.oval(0.19, -0.65, 0.18, 0.11);
		p.poly([
			[0, -0.42],
			[0, 0.26]
		]);
		p.poly([
			[-0.42, 0.02],
			[0.42, 0.02]
		]);
		p.oval(-0.28, -0.15, 0.1, 0.1, 0.3);
		p.poly(
			[
				[0.18, -0.08],
				[0.28, -0.28],
				[0.38, -0.08]
			],
			true,
			0.3
		);
	},
	(p) => {
		for (const x of [-0.4, 0.4]) {
			p.poly(
				[
					[x - 0.08, 0.25],
					[x - 0.08, -0.62],
					[x + 0.08, -0.62],
					[x + 0.08, 0.25]
				],
				true,
				x < 0 ? 0.55 : 0.08
			);
			p.poly([
				[x - 0.13, -0.7],
				[x + 0.13, -0.7]
			]);
		}
		p.glyph(PLANETS[6], 0.06, -0.2, 0.27, 0.4);
	}
];

function tarotIcon(p, col) {
	p.poly(
		[
			[-0.66, -1],
			[0.66, -1],
			[0.66, 1],
			[-0.66, 1]
		],
		true,
		0.1
	);
	p.alpha(0.5, () =>
		p.poly(
			[
				[-0.57, -0.91],
				[0.57, -0.91],
				[0.57, 0.4],
				[-0.57, 0.4]
			],
			true
		)
	);
	VIGNETTES[col](p);
	p.text(TAROT[col], 0, 0.71, 0.5);
}

function squareIcon(p, col) {
	const n = col + 3;
	const step = 1.7 / n;
	p.poly(
		[
			[-0.95, -0.95],
			[0.95, -0.95],
			[0.95, 0.95],
			[-0.95, 0.95]
		],
		true,
		0.07
	);
	SQUARES[col].forEach((v, k) => {
		p.dot(
			-0.85 + ((k % n) + 0.5) * step,
			-0.85 + (Math.floor(k / n) + 0.5) * step,
			step * (0.14 + (0.3 * v) / (n * n))
		);
	});
}

function sealIcon(p, col) {
	const path = SEALS[col];
	p.alpha(0.4, () => p.oval(0, 0, 1.08));
	p.alpha(clamp(1.1 - col * 0.07, 0.6, 1), () => p.poly(path));
	p.oval(...path[0], 0.1, 0.1, 0.5);
	p.dot(...path.at(-1), 0.09);
}
const ICONS = [shapeIcon, dayIcon, metalIcon, homeIcon, tarotIcon, squareIcon, sealIcon];

function sphere(g, col, x, y, size, color, lit) {
	const r = col === 0 ? size * 0.76 : size;
	const [light, deep] = SURFACE[col];
	const halo = g.createRadialGradient(x, y, r * 0.7, x, y, size * 1.6);
	halo.addColorStop(0, tint(color, lit ? 0.6 : 0.25));
	halo.addColorStop(1, tint(color, 0));
	g.fillStyle = halo;
	g.fillRect(x - size * 1.6, y - size * 1.6, size * 3.2, size * 3.2);
	g.save();
	if (col === 3) luminous(g, x, y, r, color, lit, (p) => p.rays(0, 0, 1.06, 1.34, 24));
	const rings = (from, to) => {
		[
			[1.35, light],
			[1.52, deep],
			[1.68, light]
		].forEach(([k, tone]) => {
			g.beginPath();
			g.ellipse(x, y, r * k, r * k * 0.3, -0.24, from, to);
			g.strokeStyle = tone;
			g.lineWidth = Math.max(0.7, r * 0.1);
			g.stroke();
		});
	};
	if (col === 0) rings(Math.PI, TAU);
	g.save();
	g.beginPath();
	g.arc(x, y, r, 0, TAU);
	g.clip();
	const base = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r * 1.1);
	base.addColorStop(0, light);
	base.addColorStop(1, deep);
	g.fillStyle = base;
	g.fillRect(x - r, y - r, r * 2, r * 2);
	if (col === 0 || col === 1 || col === 4) {
		for (let b = -4; b <= 4; b++) {
			g.beginPath();
			g.moveTo(x - r, y + b * r * 0.21);
			g.quadraticCurveTo(
				x,
				y + (b * 0.21 + 0.12 + noise(b + col * 9) * 0.1) * r,
				x + r,
				y + (b * 0.21 - 0.03) * r
			);
			g.strokeStyle = tint(b % 2 ? deep : light, col === 4 ? 0.3 : 0.62);
			g.lineWidth = r * (0.06 + noise(b * 3 + col) * 0.11);
			g.stroke();
		}
		if (col === 1) {
			g.beginPath();
			g.ellipse(x + r * 0.35, y + r * 0.32, r * 0.2, r * 0.12, 0, 0, TAU);
			g.fillStyle = '#b5492d';
			g.fill();
		}
	} else {
		for (let i = 0; i < 20; i++) {
			const t = noise(i + col * 31) * TAU;
			const d = Math.sqrt(noise(i + col * 47)) * r * 0.92;
			const q = r * (0.04 + noise(i + col * 59) * (col === 2 ? 0.2 : 0.12));
			g.beginPath();
			g.ellipse(x + Math.cos(t) * d, y + Math.sin(t) * d, q * (col === 2 ? 1.6 : 1), q, 0, 0, TAU);
			g.fillStyle = tint(col === 3 && i % 2 ? '#fffbe0' : deep, 0.32);
			g.fill();
			g.strokeStyle = tint(light, 0.4);
			g.lineWidth = Math.max(0.35, r * 0.02);
			g.stroke();
		}
		if (col === 2) {
			g.beginPath();
			g.ellipse(x, y - r * 0.94, r * 0.4, r * 0.17, 0, 0, TAU);
			g.fillStyle = '#fff4e8';
			g.fill();
		}
	}
	if (col !== 3) {
		const shade = g.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.2, x - r * 0.1, y - r * 0.1, r * 1.25);
		shade.addColorStop(0, 'rgba(255,255,255,.2)');
		shade.addColorStop(0.5, 'rgba(20,12,30,.05)');
		shade.addColorStop(1, 'rgba(8,5,24,.8)');
		g.fillStyle = shade;
		g.fillRect(x - r, y - r, r * 2, r * 2);
	}
	g.restore();
	g.beginPath();
	g.arc(x, y, r, 0, TAU);
	g.strokeStyle = tint(color, 0.85);
	g.lineWidth = lit ? 1.6 : 0.7;
	g.stroke();
	if (col === 0) rings(0, Math.PI);
	g.restore();
}

function backdrop(g, L, theme, dark) {
	const { w, h } = L;
	const fill = g.createLinearGradient(0, 0, w * 0.2, h);
	theme.bg.forEach((color, i) => fill.addColorStop(i / 2, color));
	g.fillStyle = fill;
	g.fillRect(0, 0, w, h);
	for (let i = 0; i < 190; i++) {
		const [x, y, k] = [noise(i) * w, noise(i + 300) * h, noise(i + 600)];
		g.fillStyle = tint(theme.ink, dark ? 0.2 + k * 0.6 : 0.05 + k * 0.12);
		g.beginPath();
		g.arc(x, y, 0.3 + k * (dark ? 0.9 : 1.3), 0, TAU);
		g.fill();
		if (i % 19 === 0)
			luminous(g, x, y, 3 + k * 4, tint(theme.ink, dark ? 0.7 : 0.25), false, (p) => p.rays(0, 0, 0, 1, 8));
	}
	g.strokeStyle = tint(theme.ink, 0.6);
	g.lineWidth = 0.8;
	g.strokeRect(2.5, 2.5, w - 5, h - 5);
	g.strokeStyle = tint(theme.ink, 0.25);
	g.strokeRect(5.5, 5.5, w - 11, h - 11);
	const size = Math.min(w * 0.075, h * 0.09);
	const vine = parse(
		'M-1 1 Q-1 -.2 0 -.2 Q.8 -.2 .7 .4 Q.6 .8 .2 .6 Q0 .4 .3 .3 M-.95 .3 Q-.9 -.9 -.2 -1 Q.3 -.9 .1 -.6 M-.6 -.05 Q-.2 .2 -.4 .6 O.45 -.65 .07'
	);
	for (const side of [1, -1]) {
		const mirrored = vine.map(([op, a, b, c, d]) => [op, a * side, b, op === 'Q' ? c * side : c, d]);
		luminous(g, side > 0 ? size * 1.2 : w - size * 1.2, L.bottom, size, tint(theme.ink, 0.6), false, (p) =>
			p.glyph(mirrored, 0, 0, 0.8)
		);
	}
}

function drawGrid(g, L, theme, columnLit, cellLit, anyLit) {
	const quad = (u0, u1, y0, y1) => {
		g.beginPath();
		g.moveTo(L.xAt(u0, y0), y0);
		g.lineTo(L.xAt(u1, y0), y0);
		g.lineTo(L.xAt(u1, y1), y1);
		g.lineTo(L.xAt(u0, y1), y1);
		g.closePath();
	};
	quad(0, 7, L.top, L.bottom);
	g.fillStyle = tint(theme.panel, 0.72);
	g.fill();
	for (let col = 0; col < 7; col++) {
		const color = theme.cols[col];
		const wash = g.createLinearGradient(0, L.top, 0, L.bottom);
		wash.addColorStop(0, tint(color, columnLit(col) ? 0.36 : 0.13));
		wash.addColorStop(1, tint(color, columnLit(col) ? 0.2 : 0.04));
		quad(col, col + 1, L.top, L.bottom);
		g.fillStyle = wash;
		g.fill();
		for (let row = 0; row < 7; row++) {
			const lit = cellLit(row * 7 + col);
			quad(col, col + 1, L.rows[row], L.rows[row + 1]);
			if (lit || row % 2) {
				g.fillStyle = tint(color, lit ? 0.36 : 0.05);
				g.fill();
			}
			g.strokeStyle = tint(theme.ink, 0.32);
			g.lineWidth = 0.6;
			g.stroke();
		}
	}
	for (let col = 0; col < 7; col++) {
		for (let row = 0; row < 7; row++) {
			const { x, y, r } = L.cell(row, col);
			const lit = columnLit(col);
			g.save();
			g.globalAlpha = anyLit && !lit ? 0.72 : 1;
			luminous(g, x, y, r, theme.cols[col], lit, (p) => ICONS[row](p, col));
			g.restore();
			if (cellLit(row * 7 + col)) {
				quad(col + 0.03, col + 0.97, L.rows[row] + 1, L.rows[row + 1] - 1);
				g.strokeStyle = theme.cols[col];
				g.lineWidth = 2;
				g.stroke();
			}
		}
	}
	quad(0, 7, L.top, L.bottom);
	g.strokeStyle = theme.ink;
	g.lineWidth = 1.3;
	g.stroke();
	g.fillStyle = theme.ink;
	for (const y of L.rows) {
		for (let u = 0; u <= 7; u++) {
			g.beginPath();
			g.arc(L.xAt(u, y), y, u % 7 ? 0.8 : 1.6, 0, TAU);
			g.fill();
		}
	}
}

function drawWheel(g, L, theme, asc) {
	const { cx, cy, rx, ry } = L;
	const base = Number.isFinite(asc) ? asc : 0;
	const ring = (k, color, width, drop = 0) => {
		g.beginPath();
		g.ellipse(cx, cy + drop, rx * k, ry * k, 0, 0, TAU);
		g.strokeStyle = color;
		g.lineWidth = width;
		g.stroke();
	};
	ring(1, tint(theme.ink, 0.3), 2, ry * 0.08);
	g.beginPath();
	g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
	g.fillStyle = tint(theme.panel, 0.85);
	g.fill();
	for (let sign = 0; sign < 12; sign++) {
		const start = sign * 30 - base;
		const color = theme.cols[[2, 4, 5, 1][sign % 4]];
		g.beginPath();
		for (let i = 0; i <= 10; i++) g.lineTo(...L.onWheel(start + i * 3, 1));
		for (let i = 10; i >= 0; i--) g.lineTo(...L.onWheel(start + i * 3, 0.76));
		g.closePath();
		g.fillStyle = tint(color, 0.2);
		g.fill();
		g.strokeStyle = tint(theme.ink, 0.55);
		g.lineWidth = 0.6;
		g.stroke();
		g.beginPath();
		g.moveTo(...L.onWheel(start, 0.26));
		g.lineTo(...L.onWheel(start, 0.76));
		for (let d = 5; d < 30; d += 5) {
			g.moveTo(...L.onWheel(start + d, 0.76));
			g.lineTo(...L.onWheel(start + d, d % 10 ? 0.74 : 0.72));
		}
		g.strokeStyle = tint(theme.ink, 0.25);
		g.stroke();
		const [x, y] = L.onWheel(start + 15, 0.88);
		luminous(g, x, y, Math.max(3.2, ry * 0.095), color, false, (p) => p.glyph(SIGNS[sign], 0, 0, 1));
	}
	ring(1, theme.ink, 1.3);
	ring(0.76, tint(theme.ink, 0.7), 0.8);
	ring(0.26, tint(theme.ink, 0.5), 0.7);
	luminous(g, cx, cy, ry * 0.2, theme.ink, false, (p) => p.rays(0, 0, 0.2, 1, 16));
	if (!Number.isFinite(asc)) return;
	g.beginPath();
	g.moveTo(...L.onWheel(0, 0.26));
	g.lineTo(...L.onWheel(0, 1.04));
	g.strokeStyle = theme.text;
	g.lineWidth = 1.5;
	g.stroke();
	g.fillStyle = theme.text;
	g.font = `700 ${clamp(ry * 0.2, 8, 14)}px Georgia, serif`;
	g.textAlign = 'right';
	g.textBaseline = 'middle';
	g.fillText('AC', cx - rx * 1.05, cy);
}

function drawThreads(g, L, theme, points, columnLit, anyLit) {
	const order = [0, 1, 2, 3, 4, 5, 6].filter((col) => points[col]).sort((a, b) => columnLit(a) - columnLit(b));
	const spread = (L.xAt(1, L.bottom) - L.xAt(0, L.bottom)) * 0.2;
	for (const col of order) {
		const { x, y, rim } = points[col];
		const lit = columnLit(col);
		const color = theme.cols[col];
		const drop = y - L.bottom;
		const start = L.xAt(col + 0.5, L.bottom);
		const sway = (col - 3) * L.w * 0.012;
		g.save();
		g.globalAlpha = anyLit && !lit ? 0.4 : 1;
		for (const strand of [-1, 0, 1]) {
			const path = () => {
				g.beginPath();
				g.moveTo(start + strand * spread, L.bottom);
				g.bezierCurveTo(
					start + strand * spread + sway,
					L.bottom + drop * 0.62,
					x - strand * spread - sway,
					y - drop * 0.6,
					x,
					y
				);
			};
			if (!strand) {
				path();
				g.strokeStyle = tint(color, lit ? 0.35 : 0.16);
				g.lineWidth = lit ? 8 : 4.5;
				g.stroke();
			}
			path();
			g.strokeStyle = tint(color, strand ? 0.45 : 0.95);
			g.lineWidth = strand ? 0.7 : lit ? 2.4 : 1.3;
			g.stroke();
		}
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(...rim);
		g.strokeStyle = tint(color, 0.7);
		g.lineWidth = 0.8;
		g.stroke();
		g.restore();
	}
	for (const col of order) {
		const { x, y } = points[col];
		const r = L.point * (columnLit(col) ? 1.25 : 1);
		g.beginPath();
		g.arc(x, y, r, 0, TAU);
		g.fillStyle = theme.panel;
		g.fill();
		g.strokeStyle = theme.cols[col];
		g.lineWidth = columnLit(col) ? 2 : 1;
		g.stroke();
		luminous(g, x, y, r * 0.62, theme.cols[col], columnLit(col), (p) => p.glyph(PLANETS[col], 0, 0, 1));
	}
}

/** Draws the diagram and returns hit(x, y): cell row*7+column, planet 49+column, or -1. */
export function threads64(
	canvas,
	{ dark = true, selected = -1, hover = -1, longitudes = [], asc = null, marks = [] } = {}
) {
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const g = canvas.getContext('2d');
	if (!g || !(w > 0 && h > 0)) return () => -1;
	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const [width, height] = [Math.round(w * dpr), Math.round(h * dpr)];
	if (canvas.width !== width) canvas.width = width;
	if (canvas.height !== height) canvas.height = height;
	g.setTransform(width / w, 0, 0, height / h, 0, 0);
	g.globalAlpha = 1;
	g.clearRect(0, 0, w, h);

	const theme = dark ? DARK : LIGHT;
	const L = layout64(w, h);
	const points = L.points(longitudes, asc);
	const active = [selected, hover].filter((id) => Number.isInteger(id) && id >= 0 && id < 56);
	const columnLit = (col) => active.some((id) => id % 7 === col);
	const cellLit = (id) => active.includes(id);

	backdrop(g, L, theme, dark);
	for (let col = 0; col < 7; col++) {
		const { x, y } = L.head(col);
		const color = theme.cols[col];
		sphere(g, col, x, y, L.planet, color, columnLit(col));
		luminous(g, x, h * 0.12, Math.min(L.planet * 0.5, h * 0.016), color, columnLit(col), (p) =>
			p.glyph(PLANETS[col], 0, 0, 1)
		);
		if (marks[col]) {
			g.font = `600 ${clamp(h * 0.018, 7, 13)}px Georgia, serif`;
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.fillStyle = theme.text;
			g.fillText(marks[col], x, h * 0.15, (w * 0.96 * 0.94) / 7);
		}
	}
	drawGrid(g, L, theme, columnLit, cellLit, active.length > 0);
	drawWheel(g, L, theme, asc);
	drawThreads(g, L, theme, points, columnLit, active.length > 0);

	return (x, y) => {
		if (!Number.isFinite(x) || !Number.isFinite(y)) return -1;
		if (y >= h * 0.012 && y < L.bottom) {
			const edge = Math.max(y, L.top);
			const left = L.xAt(0, edge);
			const col = Math.floor(((x - left) / (L.xAt(7, edge) - left)) * 7);
			if (col < 0 || col > 6) return -1;
			if (y < L.top) return 49 + col;
			return L.rows.findLastIndex((rowTop) => y >= rowTop) * 7 + col;
		}
		let best = -1;
		let distance = L.reach;
		points.forEach((point, col) => {
			const d = point ? Math.hypot(x - point.x, y - point.y) : Infinity;
			if (d <= distance) [best, distance] = [49 + col, d];
		});
		return best;
	};
}
