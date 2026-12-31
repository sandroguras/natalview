// wave57.mjs
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
export const EARTH_MS = 21.25;

const DARK = {
	sky: ['#0b1230', '#050817'],
	star: '#f3dfae',
	globe: ['#1b2b57', '#0c1533', '#070c20'],
	halo: '#5f83df',
	grid: '#8198d4',
	coast: '#e6c783',
	limb: '#d9bd7c',
	violet: '#a98bff',
	blue: '#c4e6ff',
	core: '#ffffff',
	text: '#f6ecd3',
	muted: '#a9b2ce',
	panel: '#0a1129',
	edge: '#d9bd7c',
	h: '#f3c05c',
	l: '#45d6c8',
	blend: 'lighter'
};
const LIGHT = {
	sky: ['#fffaf0', '#efe3cd'],
	star: '#a17a42',
	globe: ['#fffdf7', '#f3e7d0', '#dfcaa5'],
	halo: '#c79d5c',
	grid: '#94754a',
	coast: '#76501f',
	limb: '#8f6630',
	violet: '#6d49d2',
	blue: '#397fbd',
	core: '#4b2bb0',
	text: '#39291a',
	muted: '#786248',
	panel: '#fffaf0',
	edge: '#9b7440',
	h: '#a86b08',
	l: '#08776f',
	blend: 'source-over'
};

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const finite = (n, fallback) => (Number.isFinite(n) ? n : fallback);
function normal(v) {
	const n = Array.isArray(v) ? Math.hypot(v[0], v[1], v[2]) : 0;
	return Number.isFinite(n) && n > 1e-9 ? v.map((q) => q / n) : [0, 0, 1];
}

export function unit(lon, lat) {
	const c = Math.cos(lat * RAD);
	return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
}

// Position of the main crest along the source direction, in Earth radii.
export const plane57 = (ms) => 0 - ms / EARTH_MS;

export function view57(roll, tilt, cx, cy, r) {
	const lon = roll * RAD;
	const lat = clamp(tilt, -85, 85) * RAD;
	const [sl, cl, sp, cp] = [Math.sin(lon), Math.cos(lon), Math.sin(lat), Math.cos(lat)];
	const right = [-sl, cl, 0];
	const up = [-sp * cl, -sp * sl, cp];
	const toward = [cp * cl, cp * sl, sp];
	return (p) => ({ x: cx + r * dot(p, right), y: cy - r * dot(p, up), v: dot(p, toward) });
}

export function layout57(width, height) {
	const top = height * 0.75;
	const pad = clamp(width * 0.035, 10, 28);
	const inset = Math.min(20, height * 0.055);
	return {
		top,
		cx: width / 2,
		cy: top * 0.51,
		r: Math.max(1, Math.min(width * 0.38, top * 0.385)),
		left: pad,
		right: Math.max(pad + 1, width - pad),
		plotTop: top + inset + 4,
		plotBottom: Math.max(top + inset + 6, height - inset)
	};
}

export function strain57(samples, ms, key) {
	if (!samples.length) return 0;
	let lo = 0;
	let hi = samples.length - 1;
	if (ms <= samples[lo].t) return samples[lo][key];
	if (ms >= samples[hi].t) return samples[hi][key];
	while (hi - lo > 1) {
		const mid = (lo + hi) >> 1;
		if (samples[mid].t <= ms) lo = mid;
		else hi = mid;
	}
	const a = samples[lo];
	const b = samples[hi];
	return a[key] + ((b[key] - a[key]) * (ms - a.t)) / (b.t - a.t || 1);
}

// Illustrative inspiral crests from a leading-order chirp (about 30 solar masses).
// Earlier crests travel ahead of the merger crest, so their times are negative.
const CRESTS = Array.from({ length: 9 }, (_, i) => {
	const t = -1000 * ((i + 1) / 28.8) ** 1.6;
	return { t, strength: 0.62 * (i + 1) ** -0.4 };
});

const coastCache = new WeakMap();
function coastVectors(land) {
	if (!Array.isArray(land)) return [];
	let result = coastCache.get(land);
	if (!result) {
		result = land.map((line) =>
			line.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => unit(p[0], p[1]))
		);
		coastCache.set(land, result);
	}
	return result;
}

const GRID = [];
for (let lon = 0; lon < 360; lon += 15) {
	const end = lon % 90 ? 75 : 90;
	const line = [];
	for (let lat = -end; lat <= end; lat += 3) line.push(unit(lon, lat));
	GRID.push({ line, major: lon % 30 === 0 });
}
for (let lat = -75; lat <= 75; lat += 15) {
	const line = [];
	for (let lon = 0; lon <= 360; lon += 4) line.push(unit(lon, lat));
	GRID.push({ line, major: lat % 30 === 0 });
}

function trace(c, points, side) {
	let last = null;
	for (const p of points) {
		const on = p.v * side >= 0;
		if (!last) {
			if (on) c.moveTo(p.x, p.y);
		} else {
			const was = last.v * side >= 0;
			if (was !== on) {
				const k = last.v / (last.v - p.v);
				const x = last.x + (p.x - last.x) * k;
				const y = last.y + (p.y - last.y) * k;
				if (on) {
					c.moveTo(x, y);
					c.lineTo(p.x, p.y);
				} else c.lineTo(x, y);
			} else if (on) c.lineTo(p.x, p.y);
		}
		last = p;
	}
}

function ink(c, lines, side, color, alpha, width) {
	c.globalAlpha = clamp(alpha, 0, 1);
	c.strokeStyle = color;
	c.lineWidth = width;
	c.beginPath();
	for (const line of lines) trace(c, line, side);
	c.stroke();
}

function fillShape(c, points, color, alpha) {
	c.globalAlpha = alpha;
	c.fillStyle = color;
	c.beginPath();
	points.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
	c.closePath();
	c.fill();
}

function disc(c, x, y, r, color, alpha, stroke = 0) {
	c.globalAlpha = clamp(alpha, 0, 1);
	c.beginPath();
	c.arc(x, y, r, 0, TAU);
	if (stroke) {
		c.strokeStyle = color;
		c.lineWidth = stroke;
		c.stroke();
	} else {
		c.fillStyle = color;
		c.fill();
	}
}

function rounded(c, x, y, w, h, radius) {
	const r = Math.min(radius, w / 2, h / 2);
	c.beginPath();
	c.moveTo(x + r, y);
	c.lineTo(x + w - r, y);
	c.quadraticCurveTo(x + w, y, x + w, y + r);
	c.lineTo(x + w, y + h - r);
	c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	c.lineTo(x + r, y + h);
	c.quadraticCurveTo(x, y + h, x, y + h - r);
	c.lineTo(x, y + r);
	c.quadraticCurveTo(x, y, x + r, y);
	c.closePath();
}

function fit(c, value, width) {
	const text = String(value ?? '');
	if (c.measureText(text).width <= width) return text;
	const chars = Array.from(text);
	while (chars.length > 1 && c.measureText(`${chars.join('')}…`).width > width) chars.pop();
	return `${chars.join('')}…`;
}

function drawSky(c, W, H, g, theme) {
	const sky = c.createRadialGradient(g.cx, g.cy, g.r * 0.2, g.cx, g.cy, Math.max(W, H));
	sky.addColorStop(0, theme.sky[0]);
	sky.addColorStop(1, theme.sky[1]);
	c.globalAlpha = 1;
	c.fillStyle = sky;
	c.fillRect(0, 0, W, H);
	let seed = 570914;
	const random = () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	const count = Math.round(clamp((W * g.top) / 2300, 30, 220));
	for (let i = 0; i < count; i++) {
		const x = random() * W;
		const y = random() * g.top;
		const bright = random();
		disc(c, x, y, 0.35 + bright ** 5 * 1.1, theme.star, 0.16 + bright * 0.5);
	}
}

function drawGlobe(c, g, project, land, theme) {
	const halo = c.createRadialGradient(g.cx, g.cy, g.r * 0.94, g.cx, g.cy, g.r * 1.24);
	halo.addColorStop(0, theme.halo);
	halo.addColorStop(1, 'rgba(0,0,0,0)');
	disc(c, g.cx, g.cy, g.r * 1.24, halo, 0.24);
	const body = c.createRadialGradient(g.cx - g.r * 0.35, g.cy - g.r * 0.4, g.r * 0.05, g.cx, g.cy, g.r);
	theme.globe.forEach((color, i) => body.addColorStop(i / 2, color));
	disc(c, g.cx, g.cy, g.r, body, 1);
	const grid = GRID.filter((q) => q.major || g.r > 125).map((q) => q.line.map(project));
	const coasts = coastVectors(land).map((line) => line.map(project));
	ink(c, grid, -1, theme.grid, 0.07, 0.6);
	ink(c, coasts, -1, theme.coast, 0.13, 0.6);
	ink(c, grid, 1, theme.grid, 0.25, 0.65);
	ink(c, coasts, 1, theme.coast, 0.88, g.r > 150 ? 1.05 : 0.8);
	disc(c, g.cx, g.cy, g.r, theme.limb, 0.75, 1);
}

function drawWaves(c, g, project, source, ms, theme) {
	const ref = Math.abs(source[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
	const a = normal(cross(source, ref));
	const b = cross(source, a);
	const circle = (d, radius, surface) =>
		Array.from({ length: 145 }, (_, i) => {
			const u = Math.cos((i / 144) * TAU) * radius;
			const v = Math.sin((i / 144) * TAU) * radius;
			const p = project(source.map((s, j) => s * d + a[j] * u + b[j] * v));
			if (!surface) {
				const q = ((p.x - g.cx) ** 2 + (p.y - g.cy) ** 2) / g.r ** 2;
				p.v = q >= 1 ? 1 : p.v - Math.sqrt(1 - q);
			}
			return p;
		});
	const fade = (d) => Math.exp(-Math.max(0, Math.abs(d) - 1) / 1.35);
	const section = (d, strength, main) => {
		if (Math.abs(d) >= 0.999) return;
		const line = [circle(d, Math.sqrt(1 - d * d), true)];
		ink(c, line, -1, theme.violet, strength * 0.22, 0.8);
		if (main) {
			fillShape(c, line[0], theme.violet, 0.1);
			ink(c, line, 1, theme.violet, 0.14, 14);
			ink(c, line, 1, theme.violet, 0.34, 6);
			ink(c, line, 1, theme.core, 1, 1.9);
		} else {
			ink(c, line, 1, theme.violet, strength * 0.2, 5);
			ink(c, line, 1, theme.blue, strength * 0.75, 1);
		}
	};
	const hoop = (d, radius, strength, color, width) => {
		const alpha = strength * fade(d);
		if (alpha < 0.015) return;
		const line = [circle(d, radius, false)];
		ink(c, line, -1, color, alpha * 0.16, width);
		ink(c, line, 1, color, alpha * 0.16, width + 6);
		ink(c, line, 1, color, alpha, width);
	};

	c.save();
	c.globalCompositeOperation = theme.blend;
	for (const crest of CRESTS) {
		const d = plane57(ms - crest.t);
		section(d, crest.strength, false);
		hoop(d, 1.2, crest.strength * 0.75, theme.blue, 0.8);
		hoop(d, 1.48, crest.strength * 0.4, theme.violet, 0.7);
	}
	const front = plane57(ms);
	for (let i = 5; i > 0; i--) {
		section(front + i * 0.055, 0.5 * 0.7 ** i, false);
		hoop(front + i * 0.075, 1.32 + i * 0.012, 0.4 * 0.68 ** i, theme.violet, 0.8);
	}
	if (fade(front) > 0.015) {
		fillShape(c, circle(front, 1.62, false), theme.violet, 0.065 * fade(front));
	}
	section(front, 1, true);
	hoop(front, 1.14, 0.75, theme.violet, 1);
	hoop(front, 1.32, 1, theme.blue, 1.7);
	hoop(front, 1.62, 0.7, theme.violet, 1.1);
	c.restore();
}

function drawSites(c, W, g, marks, selected, hover, ms, theme) {
	const active = (m) => (m.i === selected || m.i === hover ? 1 : 0);
	const boxes = [];
	c.font = `600 ${W < 420 ? 11 : 12}px system-ui, sans-serif`;
	for (const m of [...marks].sort((p, q) => active(q) - active(p) || p.i - q.i)) {
		const on = active(m);
		const dim = m.front ? 1 : 0.34;
		const dt = ms - m.delay;
		const pulse = dt < 0 ? Math.exp(-((dt / 1.8) ** 2)) : Math.exp(-dt / 8);
		if (pulse > 0.01) {
			for (const radius of [9, 15, 24]) disc(c, m.x, m.y, radius, m.color, pulse * dim * 0.2);
			if (dt >= 0) disc(c, m.x, m.y, 6 + dt * 1.5, m.color, pulse * dim, 1.5);
		}
		if (on) disc(c, m.x, m.y, m.i === selected ? 10 : 8.5, m.color, dim, 1.5);
		disc(c, m.x, m.y, 5.4, theme.panel, dim);
		disc(c, m.x, m.y, 3.8, m.color, dim);
		if (!m.front && !on) continue;

		const label = fit(c, m.name, Math.min(150, W * 0.4));
		if (!label) continue;
		const w = c.measureText(label).width + 16;
		const h = 22;
		const options = [
			[m.x + 15, m.y - 11],
			[m.x - w - 15, m.y - 11],
			[m.x - w / 2, m.y - 37],
			[m.x - w / 2, m.y + 15],
			[m.x + 12, m.y - 36],
			[m.x - w - 12, m.y + 14]
		].map(([x, y]) => ({ x, y, w, h, i: m.i }));
		const clear = (q) =>
			q.x >= 4 &&
			q.y >= 4 &&
			q.x + w <= W - 4 &&
			q.y + h <= g.top - 4 &&
			!boxes.some((o) => q.x < o.x + o.w + 3 && q.x + w + 3 > o.x && q.y < o.y + o.h + 3 && q.y + h + 3 > o.y) &&
			!marks.some(
				(o) => o !== m && o.front && o.x > q.x - 6 && o.x < q.x + w + 6 && o.y > q.y - 6 && o.y < q.y + h + 6
			);
		const box = options.find(clear) ?? options[0];
		box.x = clamp(box.x, 4, Math.max(4, W - w - 4));
		box.y = clamp(box.y, 4, Math.max(4, g.top - h - 4));
		boxes.push(box);
		c.globalAlpha = dim * 0.8;
		c.strokeStyle = m.color;
		c.lineWidth = 1;
		c.beginPath();
		c.moveTo(m.x, m.y);
		c.lineTo(clamp(m.x, box.x, box.x + w), clamp(m.y, box.y, box.y + h));
		c.stroke();
		rounded(c, box.x, box.y, w, h, 6);
		c.globalAlpha = m.front ? 0.9 : 0.65;
		c.fillStyle = theme.panel;
		c.fill();
		c.globalAlpha = on ? 1 : dim * 0.55;
		c.stroke();
		c.globalAlpha = m.front ? 1 : 0.65;
		c.fillStyle = theme.text;
		c.textAlign = 'left';
		c.textBaseline = 'middle';
		c.fillText(label, box.x + 8, box.y + h / 2 + 0.5);
	}
	return boxes;
}

function drawStrip(c, W, H, g, samples, ms, marks, names, aligned, theme) {
	const rows = (Array.isArray(samples) ? samples : []).filter(
		(s) => Number.isFinite(s.t) && Number.isFinite(s.h) && Number.isFinite(s.l)
	);
	const valid = rows.length > 1 && rows.at(-1).t > rows[0].t;
	const start = valid ? rows[0].t : -160;
	const end = valid ? rows.at(-1).t : 40;
	const width = g.right - g.left;
	const X = (t) => g.left + ((t - start) / (end - start)) * width;
	const mid = (g.plotTop + g.plotBottom) / 2;
	const half = Math.max(1, (g.plotBottom - g.plotTop) / 2 - 3);
	const peak = rows.reduce((m, s) => Math.max(m, Math.abs(s.h), Math.abs(s.l)), 0) || 1;
	const Y = (value) => mid - (value / peak) * half;

	c.globalAlpha = 0.9;
	c.fillStyle = theme.panel;
	c.fillRect(0, g.top, W, H - g.top);
	const rule = (x1, y1, x2, y2, color, alpha, line = 1) => {
		c.globalAlpha = alpha;
		c.strokeStyle = color;
		c.lineWidth = line;
		c.beginPath();
		c.moveTo(x1, y1);
		c.lineTo(x2, y2);
		c.stroke();
	};
	rule(0, g.top, W, g.top, theme.edge, 0.4);

	c.font = '500 10px system-ui, sans-serif';
	c.textBaseline = 'middle';
	c.textAlign = 'center';
	const step = [5, 10, 20, 50, 100, 200, 500].find((s) => (s / (end - start)) * width >= 46) ?? end - start;
	const tickY = (g.plotBottom + H) / 2;
	for (let t = Math.ceil(start / step) * step; t <= end; t += step) {
		const value = Math.round(t) || 0;
		const label = `${value < 0 ? '−' : ''}${Math.abs(value)}${t + step > end ? ' ms' : ''}`;
		const room = c.measureText(label).width / 2 + 3;
		rule(X(t), g.plotTop, X(t), g.plotBottom, theme.grid, value === 0 ? 0.32 : 0.14);
		c.globalAlpha = 1;
		c.fillStyle = theme.muted;
		c.fillText(label, clamp(X(t), room, Math.max(room, W - room)), tickY);
	}
	rule(g.left, mid, g.right, mid, theme.muted, 0.5);

	const now = X(clamp(ms, start, end));
	const wave = (key) => rows.map((s) => ({ x: X(s.t), y: Y(s[key]), v: 1 }));
	const traces = valid
		? [
				[wave('l'), theme.l],
				[wave('h'), theme.h]
			]
		: [];
	for (const [line, color] of traces) ink(c, [line], 1, color, 0.38, 1);
	c.save();
	c.beginPath();
	c.rect(g.left, g.top, Math.max(0, now - g.left), H - g.top);
	c.clip();
	for (const [line, color] of traces) {
		ink(c, [line], 1, color, 0.18, 5);
		ink(c, [line], 1, color, 1, 1.5);
	}
	c.restore();

	// Separate arrivals only make sense before the two records are aligned.
	if (!aligned) {
		names.forEach((name, i) => {
			const m = marks.find((mark) => mark.name === name);
			if (!m || m.delay < start || m.delay > end) return;
			const color = i ? theme.l : theme.h;
			rule(X(m.delay), g.plotBottom - 7, X(m.delay), g.plotBottom, color, 0.95, 2);
		});
	}
	rule(now, g.plotTop, now, g.plotBottom, theme.violet, 0.22, 7);
	rule(now, g.plotTop, now, g.plotBottom, theme.core, 0.95, 1.3);
	if (valid) {
		for (const [key, color] of [
			['l', theme.l],
			['h', theme.h]
		]) {
			const y = Y(strain57(rows, clamp(ms, start, end), key));
			disc(c, now, y, 6, color, 0.24);
			disc(c, now, y, 2.8, color, 1);
		}
	}

	c.font = '600 11px system-ui, sans-serif';
	c.textAlign = 'left';
	let x = g.left;
	const legendY = (g.top + g.plotTop) / 2;
	names.forEach((name, i) => {
		rule(x, legendY, x + 13, legendY, i ? theme.l : theme.h, 1, 2.2);
		const label = fit(c, name, Math.max(12, width / 2 - 30));
		c.globalAlpha = 1;
		c.fillStyle = theme.text;
		c.fillText(label, x + 18, legendY + 0.5);
		x += c.measureText(label).width + 34;
	});
}

export function wave57(canvas, options = {}) {
	const { dark = true, land = [], samples = [], selected = -1, hover = -1, aligned = false } = options;
	const c = canvas.getContext('2d');
	if (!c) return () => -1;
	const rect = canvas.getBoundingClientRect?.();
	const W = Math.max(1, canvas.clientWidth || rect?.width || 320);
	const H = Math.max(1, canvas.clientHeight || rect?.height || 480);
	const dpr = clamp(finite(globalThis.devicePixelRatio, 1), 1, 3);
	const pixelW = Math.round(W * dpr);
	const pixelH = Math.round(H * dpr);
	if (canvas.width !== pixelW) canvas.width = pixelW;
	if (canvas.height !== pixelH) canvas.height = pixelH;
	c.setTransform(pixelW / W, 0, 0, pixelH / H, 0, 0);

	const theme = dark ? DARK : LIGHT;
	const ms = finite(options.ms, 0);
	const source = normal(options.source);
	const sites = options.sites ?? [];
	const g = layout57(W, H);
	const project = view57(finite(options.roll, 0), finite(options.tilt, 0), g.cx, g.cy, g.r);
	const marks = sites.flatMap((site, i) => {
		if (!Number.isFinite(site?.lon) || !Number.isFinite(site?.lat)) return [];
		const vector = unit(site.lon, site.lat);
		const p = project(vector);
		return [
			{
				i,
				x: p.x,
				y: p.y,
				front: p.v >= 0,
				name: site.name,
				color: site.color || theme.h,
				delay: finite(site.delay, -EARTH_MS * dot(source, vector))
			}
		];
	});

	c.save();
	c.globalCompositeOperation = 'source-over';
	c.lineCap = 'round';
	c.lineJoin = 'round';
	c.direction = 'ltr';
	drawSky(c, W, H, g, theme);
	c.save();
	c.beginPath();
	c.rect(0, 0, W, g.top);
	c.clip();
	drawGlobe(c, g, project, land, theme);
	drawWaves(c, g, project, source, ms, theme);
	const boxes = drawSites(c, W, g, marks, selected, hover, ms, theme);
	c.restore();
	const names = ['Hanford', 'Livingston'];
	drawStrip(c, W, H, g, samples, ms, marks, names, aligned, theme);
	c.restore();

	return function hit(x, y) {
		if (!(x >= 0 && x <= W && y >= 0 && y < g.top)) return -1;
		const near = marks
			.map((m) => ({ i: m.i, d: Math.hypot(m.x - x, m.y - y), back: m.front ? 0 : 8 }))
			.filter((m) => m.d <= 22)
			.sort((p, q) => p.d + p.back - q.d - q.back);
		if (near.length && near[0].d <= 10) return near[0].i;
		const box = boxes.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
		return box?.i ?? near[0]?.i ?? -1;
	};
}
