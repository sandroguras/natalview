// particles55.mjs
const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const CHEST = [0, 0, 1.28];
const RING_IN = 1.06;
const RING_OUT = 1.25;
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const GLYPHS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

const DARK = {
	top: '17,29,66',
	bottom: '4,8,22',
	ink: '238,231,212',
	line: '126,160,226',
	gold: '255,204,104',
	hot: '255,241,204',
	pink: '255,112,180',
	panel: '10,17,40',
	body: '7,13,32',
	figure: '186,210,255',
	rim: '255,228,168',
	ramp: [
		[86, 156, 255],
		[186, 202, 240],
		[255, 200, 88]
	]
};
const LIGHT = {
	top: '254,250,241',
	bottom: '239,229,208',
	ink: '62,46,28',
	line: '134,104,62',
	gold: '178,116,28',
	hot: '204,134,32',
	pink: '200,36,112',
	panel: '255,251,242',
	body: '248,240,223',
	figure: '116,86,50',
	rim: '146,88,18',
	ramp: [
		[36, 92, 176],
		[122, 104, 124],
		[184, 114, 16]
	]
};

const num = (value, fallback) => (Number.isFinite(value) ? value : fallback);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const lerp = (a, b, t) => a + (b - a) * t;
const frac = (value) => value - Math.floor(value);
const rgba = (color, alpha) => `rgba(${color},${clamp(alpha, 0, 1).toFixed(3)})`;
const rand = (n) => frac(Math.sin(n * 127.1 + 11.7) * 43758.5453);
const along = (origin, dir, s) => origin.map((value, i) => value + dir[i] * s);

/** Ecliptic degrees to a unit vector: z points to the north ecliptic pole. */
export function ecliptic55(lon, lat = 0, radius = 1) {
	const flat = Math.cos(lat * RAD) * radius;
	return [flat * Math.cos(lon * RAD), flat * Math.sin(lon * RAD), Math.sin(lat * RAD) * radius];
}

/** Local direction TO the Sun: x east, y north, z up. Azimuth is clockwise from north. */
export function sunVector55(az, alt) {
	const flat = Math.cos(alt * RAD);
	return [flat * Math.sin(az * RAD), flat * Math.cos(az * RAD), Math.sin(alt * RAD)];
}

/** Camera above the plane by tilt degrees. Positive depth is nearer to the viewer. */
export function camera55({ roll = 0, tilt = 22, cx = 0, cy = 0, scale = 1, k = 0 } = {}) {
	const cr = Math.cos(roll * RAD);
	const sr = Math.sin(roll * RAD);
	const ct = Math.cos(tilt * RAD);
	const st = Math.sin(tilt * RAD);
	return ([x, y, z]) => {
		const across = x * cr - y * sr;
		const away = x * sr + y * cr;
		const depth = z * st - away * ct;
		const p = 1 / (1 - k * depth);
		return { x: cx + across * scale * p, y: cy - (z * ct + away * st) * scale * p, depth, p };
	};
}

export function layout55(w, h, tilt, solar) {
	const st = Math.sin(tilt * RAD);
	const ct = Math.cos(tilt * RAD);
	if (!solar) {
		const scale = Math.min((w - 20) / 2.6, (h - 28) / (2 * Math.max(1.05, 1.36 * st)));
		return { cx: w / 2, cy: h / 2, scale: Math.max(1, scale), k: 0.14, R: 1 };
	}
	const R = clamp((w / h) * 1.05, 0.72, 1.35);
	const bottom = R * 1.16 * st;
	// Bound the raised hand at every roll with the full height and horizontal
	// radius of the figure, including perspective magnification.
	const top = Math.max((2.14 * ct + 0.38 * st) / (1 - 0.05 * (2.14 * st + 0.38 * ct)), bottom);
	const scale = Math.max(1, Math.min((w - 24) / (R * 2.4), (h - 32) / ((top + bottom) * 1.08)));
	return { cx: w / 2, cy: h / 2 + ((top - bottom) * scale) / 2, scale, k: 0.05, R };
}

// Mannequin stations: [height, centre x, centre y, radius x, radius y]. Front faces -y.
const mirror = (stations) => stations.map(([z, x, y, rx, ry]) => [z, -x, y, rx, ry]);
const TROUSER = [
	[0.05, 0.105, 0.01, 0.058, 0.064],
	[0.1, 0.105, 0.01, 0.056, 0.063],
	[0.28, 0.102, 0.016, 0.063, 0.07],
	[0.48, 0.098, 0, 0.064, 0.069],
	[0.68, 0.09, -0.002, 0.08, 0.088],
	[0.84, 0.082, 0, 0.09, 0.104],
	[0.9, 0.08, 0, 0.088, 0.108]
];
const SHOE = [
	[0, 0.112, -0.06, 0.046, 0.135],
	[0.03, 0.112, -0.06, 0.046, 0.135],
	[0.055, 0.11, -0.04, 0.042, 0.1],
	[0.085, 0.107, 0, 0.04, 0.055]
];
const finger = (x, base, tip) => ({
	n: 8,
	step: 0.014,
	st: [
		[base, x, -0.034, 0.01, 0.011],
		[tip - 0.012, x, -0.038, 0.008, 0.009],
		[tip, x, -0.038, 0.003, 0.004]
	]
});
const PARTS = [
	{ n: 30, st: TROUSER, seams: [0.05] },
	{ n: 30, st: mirror(TROUSER), seams: [0.05] },
	{ n: 28, st: SHOE, seams: [0], step: 0.016 },
	{ n: 28, st: mirror(SHOE), seams: [0], step: 0.016 },
	{
		n: 56,
		seams: [0.86, 1.48],
		st: [
			[0.86, 0, 0, 0.168, 0.116],
			[0.93, 0, 0.005, 0.174, 0.12],
			[1.03, 0, 0, 0.151, 0.106],
			[1.12, 0, 0, 0.138, 0.099],
			[1.24, 0, -0.005, 0.158, 0.115],
			[1.34, 0, -0.005, 0.178, 0.122],
			[1.41, 0, 0, 0.185, 0.11],
			[1.45, 0, 0.005, 0.155, 0.085],
			[1.48, 0, 0.01, 0.09, 0.066]
		]
	},
	{
		n: 26,
		st: [
			[1.47, 0, 0.01, 0.062, 0.06],
			[1.51, 0, 0.008, 0.054, 0.056],
			[1.58, 0, 0, 0.052, 0.054]
		]
	},
	{
		n: 36,
		step: 0.017,
		st: [
			[1.56, 0, -0.03, 0.03, 0.04],
			[1.58, 0, -0.025, 0.05, 0.066],
			[1.62, 0, -0.015, 0.066, 0.088],
			[1.68, 0, -0.005, 0.077, 0.098],
			[1.73, 0, 0, 0.077, 0.1],
			[1.77, 0, 0.005, 0.06, 0.08],
			[1.79, 0, 0.008, 0.036, 0.05],
			[1.8, 0, 0.01, 0.008, 0.01]
		]
	},
	{
		n: 22,
		seams: [0.88],
		st: [
			[0.88, -0.27, -0.03, 0.033, 0.036],
			[1, -0.262, -0.01, 0.038, 0.042],
			[1.12, -0.25, 0.01, 0.042, 0.046],
			[1.22, -0.238, 0.01, 0.045, 0.05],
			[1.34, -0.222, 0.005, 0.052, 0.058],
			[1.42, -0.205, 0.005, 0.052, 0.058],
			[1.45, -0.195, 0.005, 0.03, 0.04]
		]
	},
	{
		n: 18,
		step: 0.016,
		st: [
			[0.69, -0.27, -0.045, 0.008, 0.014],
			[0.72, -0.272, -0.045, 0.018, 0.034],
			[0.78, -0.276, -0.04, 0.024, 0.044],
			[0.84, -0.274, -0.035, 0.026, 0.042],
			[0.88, -0.27, -0.03, 0.024, 0.03]
		]
	},
	{
		n: 8,
		step: 0.014,
		st: [
			[0.76, -0.262, -0.09, 0.007, 0.008],
			[0.84, -0.264, -0.07, 0.011, 0.013]
		]
	},
	{
		n: 24,
		seams: [1.93],
		st: [
			[1.37, 0.188, 0, 0.045, 0.055],
			[1.42, 0.215, 0, 0.06, 0.06],
			[1.48, 0.25, 0, 0.056, 0.055],
			[1.57, 0.3, -0.005, 0.05, 0.05],
			[1.67, 0.335, -0.01, 0.044, 0.046],
			[1.8, 0.338, -0.02, 0.04, 0.042],
			[1.93, 0.325, -0.03, 0.034, 0.036]
		]
	},
	{
		n: 18,
		step: 0.016,
		st: [
			[1.93, 0.325, -0.03, 0.024, 0.028],
			[1.97, 0.323, -0.032, 0.038, 0.022],
			[2.04, 0.32, -0.034, 0.041, 0.018]
		]
	},
	{
		n: 8,
		step: 0.014,
		st: [
			[1.965, 0.284, -0.034, 0.012, 0.012],
			[2.045, 0.26, -0.04, 0.007, 0.008]
		]
	},
	finger(0.289, 2.04, 2.105),
	finger(0.31, 2.04, 2.135),
	finger(0.331, 2.04, 2.14),
	finger(0.351, 2.04, 2.115)
];

function station(stations, z) {
	let i = 1;
	while (i < stations.length - 1 && stations[i][0] < z) i += 1;
	const a = stations[i - 1];
	const b = stations[i];
	const t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
	return a.map((value, j) => lerp(value, b[j], t));
}

let figureCache;
/** Horizontal body contours, each {seam, pts: [x, y, z, normalX, normalY][]}. */
export function figure55() {
	if (figureCache) return figureCache;
	figureCache = [];
	for (const { st, n, seams = [], step = 0.021 } of PARTS) {
		const low = st[0][0];
		const high = st[st.length - 1][0];
		const count = Math.max(1, Math.round((high - low) / step));
		for (let j = 0; j <= count; j += 1) {
			const height = lerp(low, high, j / count);
			const [z, x, y, rx, ry] = station(st, height);
			const pts = [];
			for (let i = 0; i < n; i += 1) {
				const c = Math.cos((i / n) * TAU);
				const s = Math.sin((i / n) * TAU);
				const length = Math.hypot(c / rx, s / ry);
				pts.push([x + c * rx, y + s * ry, z, c / rx / length, s / ry / length]);
			}
			figureCache.push({ pts, seam: seams.some((value) => Math.abs(value - height) < step / 2) });
		}
	}
	return figureCache;
}

function trace(ctx, points, close = false) {
	points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
	if (close) ctx.closePath();
}

function circle(project, radius, from = 0, to = 360, step = 4, center = [0, 0, 0]) {
	const count = Math.max(1, Math.ceil((to - from) / step));
	return Array.from({ length: count + 1 }, (_, i) =>
		project(along(center, ecliptic55(lerp(from, to, i / count)), radius))
	);
}

function stroke(ctx, color, width = 1) {
	ctx.strokeStyle = color;
	ctx.lineWidth = width;
	ctx.stroke();
}

function dot(ctx, x, y, radius, color) {
	ctx.fillStyle = color;
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, TAU);
	ctx.fill();
}

function glow(ctx, x, y, radius, color, alpha) {
	const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
	g.addColorStop(0, rgba(color, alpha));
	g.addColorStop(0.4, rgba(color, alpha * 0.35));
	g.addColorStop(1, rgba(color, 0));
	dot(ctx, x, y, radius, g);
}

function backdrop(ctx, w, h, c, dark) {
	const g = ctx.createLinearGradient(0, 0, 0, h);
	g.addColorStop(0, rgba(c.top, 1));
	g.addColorStop(1, rgba(c.bottom, 1));
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, w, h);
	const count = Math.round(clamp((w * h) / 1500, 70, 320));
	for (let i = 0; i < count; i += 1) {
		const bright = rand(i + 900) ** 3;
		const size = 0.55 + bright * 1.1;
		ctx.fillStyle = rgba(i % 9 ? c.ink : c.gold, (dark ? 0.16 : 0.08) + bright * (dark ? 0.62 : 0.2));
		ctx.fillRect(rand(i + 1) * w, rand(i + 400) * h, size, size);
	}
}

function eventColor(energy, ramp) {
	const t = clamp((Math.log10(Math.max(1, num(energy, 1))) - 1.7) / 1.8, 0, 1);
	const i = t < 0.5 ? 0 : 1;
	const mixed = ramp[i].map((value, j) => Math.round(lerp(value, ramp[i + 1][j], t * 2 - i)));
	return { t, color: mixed.join(',') };
}

function sphereMesh(project) {
	const sides = [[], []];
	const add = (points) => {
		for (let i = 1; i < points.length; i += 1) {
			const front = points[i - 1].depth + points[i].depth >= 0;
			sides[front ? 1 : 0].push(points[i - 1], points[i]);
		}
	};
	for (let lon = 0; lon < 360; lon += 15) {
		add(Array.from({ length: 31 }, (_, i) => project(ecliptic55(lon, i * 6 - 90))));
	}
	for (let lat = -75; lat <= 75; lat += 15) {
		add(Array.from({ length: 73 }, (_, i) => project(ecliptic55(i * 5, lat))));
	}
	return sides;
}

function drawMesh(ctx, points, color) {
	ctx.beginPath();
	for (let i = 0; i < points.length; i += 2) {
		ctx.moveTo(points[i].x, points[i].y);
		ctx.lineTo(points[i + 1].x, points[i + 1].y);
	}
	stroke(ctx, color, 0.65);
}

function drawZodiac(ctx, project, scale, c, dark, signs) {
	const middle = (RING_IN + RING_OUT) / 2;
	const loop = circle(project, middle, 0, 360, 3);
	for (const [width, alpha] of [
		[0.34, 0.045],
		[0.24, 0.06],
		[0.16, 0.07]
	]) {
		ctx.beginPath();
		trace(ctx, loop, true);
		stroke(ctx, rgba(c.gold, alpha), width * scale);
	}
	for (let i = 0; i < 12; i += 1) {
		ctx.beginPath();
		trace(
			ctx,
			[
				...circle(project, RING_IN, i * 30, i * 30 + 30, 3),
				...circle(project, RING_OUT, i * 30, i * 30 + 30, 3).reverse()
			],
			true
		);
		ctx.fillStyle = rgba(i % 2 ? c.panel : c.gold, i % 2 ? 0.62 : dark ? 0.17 : 0.2);
		ctx.fill();
	}
	for (const [radius, width, alpha] of [
		[RING_IN, 1.3, 0.9],
		[RING_OUT, 1, 0.65]
	]) {
		ctx.beginPath();
		trace(ctx, circle(project, radius, 0, 360, 3), true);
		stroke(ctx, rgba(c.gold, alpha), width);
	}
	const step = scale > 145 ? 1 : scale > 100 ? 2 : 5;
	ctx.beginPath();
	for (let degree = 0; degree < 360; degree += step) {
		if (degree % 30 === 0) continue;
		const length = degree % 10 === 0 ? 0.05 : degree % 5 === 0 ? 0.035 : 0.02;
		trace(ctx, [project(ecliptic55(degree, 0, RING_IN)), project(ecliptic55(degree, 0, RING_IN + length))]);
	}
	stroke(ctx, rgba(c.gold, 0.6), 0.7);
	ctx.beginPath();
	for (let degree = 0; degree < 360; degree += 30) {
		trace(ctx, [project(ecliptic55(degree, 0, RING_IN)), project(ecliptic55(degree, 0, RING_OUT))]);
	}
	stroke(ctx, rgba(c.gold, 0.8), 1);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	for (let i = 0; i < 12; i += 1) {
		const p = project(ecliptic55(i * 30 + 15, 0, middle + 0.02));
		ctx.font = `600 ${(clamp(scale * 0.105, 11, 24) * p.p).toFixed(1)}px ${FONT}`;
		ctx.fillStyle = rgba(dark ? c.hot : c.ink, clamp(0.78 + p.depth * 0.22, 0.5, 1));
		ctx.fillText(`${signs?.[i] ?? GLYPHS[i]}\uFE0E`, p.x, p.y);
	}
}

function drawNatal(ctx, project, scale, c, points) {
	const placed = [];
	const valid = points.filter((point) => Number.isFinite(point?.lon)).sort((a, b) => a.lon - b.lon);
	for (const point of valid) {
		let level = 0;
		const clash = (other) => {
			const gap = Math.abs(((point.lon - other.point.lon + 540) % 360) - 180);
			return other.level === level && gap < 14;
		};
		while (level < 4 && placed.some(clash)) level += 1;
		placed.push({ point, level, p: project(ecliptic55(point.lon, 0, 0.88 - level * 0.155)) });
	}
	const center = project([0, 0, 0]);
	const size = clamp(scale * 0.052, 7.5, 12);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	for (const { point } of placed) {
		ctx.globalAlpha = 0.42;
		ctx.beginPath();
		trace(ctx, [center, project(ecliptic55(point.lon, 0, RING_IN))]);
		stroke(ctx, point.color || rgba(c.gold, 1), 0.9);
	}
	placed.sort((a, b) => a.p.depth - b.p.depth);
	for (const { point, p } of placed) {
		const color = point.color || rgba(c.gold, 1);
		const edge = project(ecliptic55(point.lon, 0, RING_IN));
		ctx.globalAlpha = 1;
		dot(ctx, edge.x, edge.y, 2.2, color);
		dot(ctx, p.x, p.y, size, rgba(c.panel, 0.9));
		stroke(ctx, color, 1.1);
		ctx.fillStyle = color;
		ctx.font = `600 ${(size * 1.35).toFixed(1)}px ${FONT}`;
		ctx.fillText(point.glyph ? `${point.glyph}\uFE0E` : String(point.name ?? '').slice(0, 2), p.x, p.y + 0.5);
	}
	ctx.globalAlpha = 1;
}

function drawBead(ctx, item, dark) {
	const fade = clamp(0.68 + item.depth * 0.34, 0.3, 1);
	dot(ctx, item.x, item.y, item.size * 3.1, rgba(item.color, (dark ? 0.09 : 0.07) * fade));
	dot(ctx, item.x, item.y, item.size * 1.85, rgba(item.color, 0.2 * fade));
	dot(ctx, item.x, item.y, item.size, rgba(item.color, fade));
	if (item.depth > 0) {
		dot(ctx, item.x - item.size * 0.25, item.y - item.size * 0.25, item.size * 0.34, 'rgba(255,255,255,0.8)');
	}
}

function drawFocus(ctx, item, project, c, w, h, boxes) {
	const { lon, lat, label } = item.event;
	const steps = Math.max(2, Math.ceil(Math.abs(lat) / 4));
	const path = Array.from({ length: steps + 1 }, (_, i) => project(ecliptic55(lon, lat * (1 - i / steps))));
	const foot = project(ecliptic55(lon, 0, RING_IN));
	path.push(foot);
	for (const [width, alpha] of [
		[6, 0.16],
		[1.7, 1]
	]) {
		ctx.beginPath();
		trace(ctx, path);
		stroke(ctx, rgba(c.pink, alpha), width);
	}
	dot(ctx, foot.x, foot.y, 3, rgba(c.pink, 1));
	glow(ctx, item.x, item.y, item.size * 6 + 8, c.pink, 0.6);
	dot(ctx, item.x, item.y, item.size + 1.6, rgba(c.pink, 1));
	dot(ctx, item.x, item.y, item.size * 0.55, 'rgba(255,255,255,0.95)');
	ctx.beginPath();
	ctx.arc(item.x, item.y, item.size + 5.5, 0, TAU);
	stroke(ctx, rgba(c.pink, 0.8), 1.1);

	const text = String(label ?? '');
	if (!text) return;
	ctx.font = `600 12px ${FONT}`;
	const bw = ctx.measureText(text).width + 18;
	const bh = 24;
	const right = item.x + 16 + bw < w - 6;
	const bx = clamp(right ? item.x + 16 : item.x - 16 - bw, 6, Math.max(6, w - bw - 6));
	let by = clamp(item.y - 32, 6, Math.max(6, h - bh - 6));
	const other = boxes.find((box) => bx < box.x + box.w && bx + bw > box.x && Math.abs(by - box.y) < bh + 4);
	if (other) by = other.y + bh * 2 + 10 < h ? other.y + bh + 4 : other.y - bh - 4;
	boxes.push({ x: bx, y: by, w: bw });
	ctx.beginPath();
	if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 6);
	else ctx.rect(bx, by, bw, bh);
	ctx.fillStyle = rgba(c.panel, 0.94);
	ctx.fill();
	stroke(ctx, rgba(c.pink, 0.85), 1);
	ctx.fillStyle = rgba(c.ink, 1);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
}

function drawSphere(ctx, w, h, c, view, options) {
	const { events, points, signs, dark, selected, hover } = options;
	const { cx, cy, scale, k } = view;
	const project = camera55(view);
	const rim = scale / Math.sqrt(1 - k * k);
	const beadScale = clamp(scale / 190, 0.72, 1.3);
	const items = [];
	events.forEach((event, index) => {
		if (!Number.isFinite(event?.lon) || !Number.isFinite(event?.lat)) return;
		const p = project(ecliptic55(event.lon, event.lat));
		const { t, color } = eventColor(event.energy, c.ramp);
		items.push({ ...p, event, index, color, size: (1.5 + t * 2.3) * beadScale * p.p });
	});
	items.sort((a, b) => a.depth - b.depth);

	glow(ctx, cx, cy, rim * 1.5, c.line, dark ? 0.28 : 0.16);
	const ball = ctx.createRadialGradient(cx - rim * 0.3, cy - rim * 0.4, 0, cx, cy, rim);
	ball.addColorStop(0, rgba(c.line, dark ? 0.2 : 0.1));
	ball.addColorStop(0.75, rgba(c.line, 0.05));
	ball.addColorStop(1, rgba(c.line, dark ? 0.24 : 0.17));
	dot(ctx, cx, cy, rim, ball);
	const [back, front] = sphereMesh(project);
	drawMesh(ctx, back, rgba(c.line, 0.14));
	const beads = (test) => items.filter(test).forEach((item) => drawBead(ctx, item, dark));

	// Painter's order: far south, translucent disk, near south, zodiac ring, north.
	beads((item) => item.event.lat < 0 && item.depth < 0);
	ctx.beginPath();
	trace(ctx, circle(project, 1, 0, 360, 3), true);
	const disk = ctx.createRadialGradient(cx, cy, 0, cx, cy, rim);
	disk.addColorStop(0, rgba(c.gold, dark ? 0.2 : 0.16));
	disk.addColorStop(1, rgba(c.line, 0.09));
	ctx.fillStyle = disk;
	ctx.fill();
	stroke(ctx, rgba(c.gold, 0.45), 0.8);
	beads((item) => item.event.lat < 0 && item.depth >= 0);
	drawZodiac(ctx, project, scale, c, dark, signs);
	drawNatal(ctx, project, scale, c, points);
	drawMesh(ctx, front, rgba(c.line, dark ? 0.25 : 0.28));
	beads((item) => item.event.lat >= 0);
	ctx.beginPath();
	ctx.arc(cx, cy, rim, 0, TAU);
	stroke(ctx, rgba(c.line, 0.55), 1);

	const resolve = (value) => (Number.isInteger(value) ? value : events.indexOf(value));
	const chosen = resolve(selected);
	const hovered = resolve(hover);
	const boxes = [];
	for (const index of new Set([hovered, chosen])) {
		const item = items.find((candidate) => candidate.index === index);
		if (item) drawFocus(ctx, item, project, c, w, h, boxes);
	}
	return (x, y) => {
		let best = -1;
		let score = Infinity;
		for (const item of items) {
			const distance = Math.hypot(item.x - x, item.y - y);
			const value = distance + (item.depth < 0 ? 3 : 0);
			if (distance <= Math.max(13, item.size + 7) && value < score) {
				score = value;
				best = item.index;
			}
		}
		return best;
	};
}

function drawCompass(ctx, project, view, c, sun) {
	const { R, scale } = view;
	const outer = circle(project, R, 0, 360, 3);
	const center = project([0, 0, 0]);
	const floor = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, R * scale);
	floor.addColorStop(0, rgba(c.gold, 0.26));
	floor.addColorStop(0.45, rgba(c.line, 0.12));
	floor.addColorStop(1, rgba(c.line, 0.05));
	ctx.beginPath();
	trace(ctx, outer, true);
	ctx.fillStyle = floor;
	ctx.fill();
	stroke(ctx, rgba(c.gold, 0.1), 9);
	stroke(ctx, rgba(c.gold, 0.85), 1.3);
	ctx.beginPath();
	for (const part of [0.2, 0.4, 0.6, 0.8, 0.93]) trace(ctx, circle(project, R * part), true);
	for (let az = 0; az < 360; az += 15) {
		const dir = sunVector55(az, 0);
		trace(ctx, [project(along([0, 0, 0], dir, R * (az % 45 ? 0.2 : 0))), project(along([0, 0, 0], dir, R))]);
	}
	stroke(ctx, rgba(c.line, 0.34), 0.75);
	ctx.beginPath();
	for (let az = 0; az < 360; az += 5) {
		const dir = sunVector55(az, 0);
		trace(ctx, [project(along([0, 0, 0], dir, R * (az % 15 ? 0.965 : 0.93))), project(along([0, 0, 0], dir, R))]);
	}
	stroke(ctx, rgba(c.gold, 0.75), 0.9);
	ctx.beginPath();
	trace(ctx, [center, project(along([0, 0, 0], sunVector55(sun.az, 0), R))]);
	ctx.setLineDash([4, 4]);
	stroke(ctx, rgba(c.gold, 0.8), 1.2);
	ctx.setLineDash([]);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	['N', 'E', 'S', 'W'].forEach((mark, i) => {
		const p = project(along([0, 0, 0], sunVector55(i * 90, 0), R * 1.1));
		ctx.font = `700 ${clamp(scale * 0.075, 10, 15).toFixed(1)}px ${FONT}`;
		ctx.fillStyle = rgba(i ? c.ink : c.gold, i ? 0.78 : 1);
		ctx.fillText(mark, p.x, p.y);
	});
}

function drawFigure(ctx, project, view, c, dark, sunDir) {
	const cr = Math.cos(view.roll * RAD);
	const sr = Math.sin(view.roll * RAD);
	const ct = Math.cos(view.tilt * RAD);
	const rings = figure55();
	const buckets = [[], [], [], []]; // back, front, sunlit, contour
	ctx.beginPath();
	for (const { pts, seam } of rings) {
		pts.forEach((point, i) => {
			const p = project(point);
			if (i) ctx.lineTo(p.x, p.y);
			else ctx.moveTo(p.x, p.y);
			const facing = -(point[3] * sr + point[4] * cr) * ct;
			const lit = point[3] * sunDir[0] + point[4] * sunDir[1] > 0.35;
			const bucket = Math.abs(facing) < 0.24 || (seam && facing > 0) ? 3 : facing < 0 ? 0 : lit ? 2 : 1;
			buckets[bucket].push(p.x, p.y);
		});
		ctx.closePath();
	}
	ctx.fillStyle = rgba(c.body, dark ? 0.72 : 0.78);
	ctx.fill();
	const size = clamp(view.scale * 0.0056, 0.75, 1.6);
	const styles = [
		[c.figure, 0.16, 0.8],
		[c.figure, 0.74, 1],
		[c.gold, 0.9, 1.08],
		[c.rim, 0.98, 1.2]
	];
	buckets.forEach((flat, index) => {
		const [color, alpha, factor] = styles[index];
		const side = size * factor;
		ctx.fillStyle = rgba(color, alpha);
		for (let i = 0; i < flat.length; i += 2) ctx.fillRect(flat[i] - side / 2, flat[i + 1] - side / 2, side, side);
	});
}

function drawSun(ctx, p, c, scale, below) {
	const radius = clamp(scale * 0.045, 5.5, 9);
	glow(ctx, p.x, p.y, radius * 5, c.gold, 0.65);
	dot(ctx, p.x, p.y, radius, rgba(c.gold, 1));
	dot(ctx, p.x, p.y, radius * 0.55, rgba(c.hot, 1));
	ctx.beginPath();
	for (let i = 0; i < 12; i += 1) {
		const x = Math.cos((i / 12) * TAU);
		const y = Math.sin((i / 12) * TAU);
		const end = radius * (i % 2 ? 1.65 : 1.95);
		ctx.moveTo(p.x + x * radius * 1.35, p.y + y * radius * 1.35);
		ctx.lineTo(p.x + x * end, p.y + y * end);
	}
	stroke(ctx, rgba(c.gold, 0.9), 1.2);
	if (!below) return;
	ctx.beginPath();
	ctx.arc(p.x, p.y, radius * 2.3, 0, TAU);
	ctx.setLineDash([2, 3]);
	stroke(ctx, rgba(c.line, 0.9), 1);
	ctx.setLineDash([]);
}

function drawSolar(ctx, w, h, c, view, { dark, sun, phase }) {
	const project = camera55(view);
	const dir = sunVector55(sun.az, sun.alt);
	const u = [Math.cos(sun.az * RAD), -Math.sin(sun.az * RAD), 0];
	const v = [dir[1] * u[2] - dir[2] * u[1], dir[2] * u[0] - dir[0] * u[2], dir[0] * u[1] - dir[1] * u[0]];
	const reach = (sign, margin) => {
		let s = 0.35;
		while (s < 2.7) {
			const p = project(along(CHEST, dir, sign * (s + 0.05)));
			if (p.x < margin || p.y < margin || p.x > w - margin || p.y > h - margin) break;
			s += 0.05;
		}
		return s;
	};
	const source = reach(1, 25);
	const exit = reach(-1, -24);
	const chest = project(CHEST);
	const sunFront = project(along(CHEST, dir, 1)).depth > chest.depth;
	const rays = Array.from({ length: 88 }, (_, i) => {
		const angle = rand(i + 50) * TAU;
		const radius = 0.185 * Math.sqrt(rand(i + 150));
		const a = Math.cos(angle) * radius;
		const b = Math.sin(angle) * radius;
		return { base: CHEST.map((value, j) => value + u[j] * a + v[j] * b), seed: rand(i + 250), speed: 1 + (i % 2) };
	});

	const beam = (sign) => {
		const limit = sign > 0 ? source : exit;
		const end = project(along(CHEST, dir, sign * limit));
		const fade = (alpha) => {
			const g = ctx.createLinearGradient(chest.x, chest.y, end.x, end.y);
			g.addColorStop(0, rgba(c.gold, alpha));
			g.addColorStop(0.65, rgba(c.gold, alpha * 0.7));
			g.addColorStop(1, rgba(c.gold, sign > 0 ? alpha * 0.35 : 0));
			return g;
		};
		if (sign > 0) drawSun(ctx, end, c, view.scale, sun.alt < 0);
		ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
		for (const [width, alpha] of [
			[0.44, 0.07],
			[0.28, 0.1]
		]) {
			ctx.beginPath();
			trace(ctx, [chest, end]);
			stroke(ctx, fade(alpha), width * view.scale);
		}
		ctx.beginPath();
		for (const ray of rays) trace(ctx, [project(ray.base), project(along(ray.base, dir, sign * limit))]);
		stroke(ctx, fade(dark ? 0.24 : 0.3), 0.6);
		const size = clamp(view.scale * 0.0085, 0.9, 1.9);
		for (const ray of rays) {
			for (let j = 0; j < 3; j += 1) {
				const f = frac(ray.seed + j / 3 + phase * ray.speed);
				const s = source - f * (source + exit);
				if (s * sign < 0) continue;
				const alpha = Math.sqrt(Math.max(0, Math.sin(f * Math.PI)));
				const p = project(along(ray.base, dir, s));
				const tail = project(along(ray.base, dir, Math.min(source, s + 0.085)));
				ctx.beginPath();
				trace(ctx, [tail, p]);
				stroke(ctx, rgba(c.gold, alpha * 0.65), size);
				dot(ctx, p.x, p.y, size, rgba(c.hot, alpha));
			}
		}
		ctx.globalCompositeOperation = 'source-over';
	};

	glow(ctx, chest.x, chest.y, view.scale * 1.15, c.line, dark ? 0.2 : 0.1);
	beam(sunFront ? -1 : 1);
	drawCompass(ctx, project, view, c, sun);
	// Where the stream crosses the floor, a warm patch shows its path through the Earth.
	if (Math.abs(dir[2]) > 0.05) {
		const s = -CHEST[2] / dir[2];
		if (s < source && s > -exit) {
			ctx.beginPath();
			trace(ctx, circle(project, 0.2, 0, 360, 10, along(CHEST, dir, s)), true);
			ctx.fillStyle = rgba(c.gold, 0.22);
			ctx.fill();
			stroke(ctx, rgba(c.gold, 0.75), 1);
		}
	}
	drawFigure(ctx, project, view, c, dark, dir);
	glow(ctx, chest.x, chest.y, view.scale * 0.27, c.gold, dark ? 0.62 : 0.42);
	beam(sunFront ? 1 : -1);
	return () => -1;
}

export function particles55(canvas, options = {}) {
	const box = canvas.getBoundingClientRect?.() ?? {};
	const w = canvas.clientWidth || box.width || 0;
	const h = canvas.clientHeight || box.height || 0;
	const ctx = canvas.getContext('2d');
	if (!ctx || w < 2 || h < 2) return () => -1;
	const dpr = clamp(num(globalThis.devicePixelRatio, 1), 1, 3);
	const pixelWidth = Math.round(w * dpr);
	const pixelHeight = Math.round(h * dpr);
	if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
	if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

	const solar = Boolean(options.solar);
	const dark = options.dark ?? true;
	const roll = num(options.roll, 0);
	const tilt = clamp(num(options.tilt, 22), 15, 80);
	const view = { ...layout55(w, h, tilt, solar), roll, tilt };
	const colors = dark ? DARK : LIGHT;
	ctx.setTransform(pixelWidth / w, 0, 0, pixelHeight / h, 0, 0);
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'source-over';
	ctx.setLineDash([]);
	ctx.lineCap = 'butt';
	ctx.lineJoin = 'round';
	ctx.clearRect(0, 0, w, h);
	backdrop(ctx, w, h, colors, dark);
	if (solar) {
		const sun = { az: num(options.sun?.az, 180), alt: clamp(num(options.sun?.alt, 35), -90, 90) };
		return drawSolar(ctx, w, h, colors, view, { dark, sun, phase: frac(num(options.phase, 0)) });
	}
	return drawSphere(ctx, w, h, colors, view, {
		dark,
		events: options.events ?? [],
		points: options.points ?? [],
		signs: options.signs,
		selected: options.selected,
		hover: options.hover
	});
}
