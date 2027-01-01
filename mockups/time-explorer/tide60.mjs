// tide60.mjs
const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const DAY = 1440;
const ORBIT = 1.36;
const RELIEF_PER_CM = 0.0035;
const RELIEF_MAX = 0.14;
const LIGHT = [-0.42, 0.5, 0.757];
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

const THEMES = {
	dark: {
		sky: ['#17204a', '#0a1030', '#050818'],
		star: '#fff3d6',
		starAlpha: 0.75,
		text: '#e9e4d6',
		muted: '#a3a8c6',
		rule: 'rgba(190,200,255,.13)',
		zero: 'rgba(255,232,184,.5)',
		body: ['#26346e', '#111a44', '#070b22'],
		halo: '255,211,130',
		rim: 'rgba(255,226,165,.65)',
		neutral: [126, 134, 178],
		positive: [255, 207, 112],
		negative: [150, 166, 255],
		total: '#ffd98a',
		sun: '#ffae4a',
		moon: '#aab6ff',
		rose: '#ff7fa3',
		pill: 'rgba(12,18,48,.92)',
		pillEdge: 'rgba(255,217,138,.4)',
		bead: '#fffaf0'
	},
	light: {
		sky: ['#fffdf7', '#f7f0e1', '#eadfc8'],
		star: '#a27a3c',
		starAlpha: 0.28,
		text: '#3c2d1c',
		muted: '#76634b',
		rule: 'rgba(100,72,34,.14)',
		zero: 'rgba(100,72,34,.55)',
		body: ['#87715a', '#554333', '#30251d'],
		halo: '176,124,48',
		rim: 'rgba(132,90,34,.8)',
		neutral: [176, 160, 143],
		positive: [255, 214, 128],
		negative: [174, 186, 255],
		total: '#85560f',
		sun: '#b56a08',
		moon: '#5360b5',
		rose: '#c93566',
		pill: 'rgba(255,252,244,.95)',
		pillEdge: 'rgba(133,86,15,.4)',
		bead: '#fffdf7'
	}
};

const CRATERS = [
	[-0.35, -0.3, 0.2],
	[0.28, -0.42, 0.13],
	[0.36, 0.2, 0.22],
	[-0.22, 0.36, 0.16],
	[0.02, -0.04, 0.1],
	[-0.6, 0.12, 0.1],
	[0.08, 0.66, 0.11]
];
const SUNSPOTS = [
	[-0.3, -0.2, 0.16],
	[0.25, 0.3, 0.2],
	[0.35, -0.35, 0.12],
	[-0.2, 0.45, 0.1]
];

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const rgba = (rgb, alpha) => `rgba(${rgb.map(Math.round).join(',')},${alpha.toFixed(3)})`;
const seriesKey = (mode) => (mode === 'sun' || mode === 'moon' ? mode : 'total');

export function unit60(lat, lon) {
	const c = Math.cos(lat * RAD);
	return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
}

export function fieldCm60(point, { sun, moon, mode, offset = 0, correction }) {
	const part = (body) => (body.amplitude * (3 * dot(body.vector, point) ** 2 - 1)) / 2;
	if (mode === 'sun') return part(sun);
	if (mode === 'moon') return part(moon);
	return part(sun) + part(moon) + (correction?.(point) ?? offset);
}

export function layout60(width, height, state) {
	const { roll, tilt, lat, lon, sun, moon, relief } = state;
	const split = height * 0.25;
	const area = height - split;
	const R = Math.max(12, Math.min(width * 0.31, (area - 28) * 0.31));
	const cx = width / 2;
	const cy = split + area / 2;
	const t = clamp(tilt, -85, 85) * RAD;
	const r = roll * RAD;
	const front = unit60(t / RAD, roll);
	const east = [-Math.sin(r), Math.cos(r), 0];
	const north = [-Math.sin(t) * Math.cos(r), -Math.sin(t) * Math.sin(r), Math.cos(t)];

	const project = (point, cm = 0) => {
		const k = R * (relief ? 1 + clamp(cm * RELIEF_PER_CM, -RELIEF_MAX, RELIEF_MAX) : 1);
		return { x: cx + k * dot(point, east), y: cy - k * dot(point, north), depth: dot(point, front) };
	};

	const orbRadius = clamp(R * 0.12, 8, 22);
	const angle = (vector, fallback) => {
		const x = dot(vector, east);
		const y = dot(vector, north);
		return Math.hypot(x, y) < 1e-6 ? fallback : Math.atan2(y, x);
	};
	let sunAngle = angle(sun.vector, Math.PI / 4);
	let moonAngle = angle(moon.vector, (3 * Math.PI) / 4);
	const distance = R * ORBIT;
	const gap = 2 * Math.asin(Math.min(0.95, (orbRadius * 2 + 20) / (2 * distance)));
	const delta = Math.atan2(Math.sin(moonAngle - sunAngle), Math.cos(moonAngle - sunAngle));
	if (Math.abs(delta) < gap) {
		const middle = sunAngle + delta / 2;
		const side = delta < 0 ? -1 : 1;
		sunAngle = middle - (side * gap) / 2;
		moonAngle = middle + (side * gap) / 2;
	}
	const orb = (theta, vector) => ({
		x: cx + distance * Math.cos(theta),
		y: cy - distance * Math.sin(theta),
		r: orbRadius,
		theta,
		depth: dot(vector, front)
	});

	const sitePoint = unit60(lat, lon);
	const site = project(sitePoint, fieldCm60(sitePoint, state));
	site.visible = site.depth > 0.015;

	return {
		width,
		height,
		split,
		cx,
		cy,
		R,
		front,
		east,
		north,
		project,
		site,
		chart: { left: 44, right: width - 14, top: Math.max(9, height * 0.03), bottom: split - 16 },
		sun: orb(sunAngle, sun.vector),
		moon: orb(moonAngle, moon.vector)
	};
}

function hitTester(layout) {
	const { chart, split, width, height, sun, moon, site } = layout;
	return (x, y) => {
		if (!Number.isFinite(x) || !Number.isFinite(y)) return -1;
		if (x < 0 || y < 0 || x > width || y > height) return -1;
		if (y <= split) {
			if (x < chart.left - 10 || x > chart.right + 10) return -1;
			return clamp(Math.round(((x - chart.left) / (chart.right - chart.left)) * DAY), 0, DAY - 1);
		}
		const targets = [
			{ code: 1440, x: sun.x, y: sun.y, r: Math.max(22, sun.r + 6) },
			{ code: 1441, x: moon.x, y: moon.y, r: Math.max(22, moon.r + 6) }
		];
		if (site.visible) targets.push({ code: 1442, x: site.x, y: site.y - 8, r: 22 });
		let best = -1;
		let nearest = Infinity;
		for (const target of targets) {
			const d = Math.hypot(x - target.x, y - target.y);
			if (d <= target.r && d < nearest) {
				nearest = d;
				best = target.code;
			}
		}
		return best;
	};
}

let gridCache = { rings: 0, points: [] };
function gridPoints(R) {
	const rings = clamp(Math.round((Math.PI * R) / 4.2), 36, 120);
	if (gridCache.rings === rings) return gridCache.points;
	const points = [];
	for (let i = 0; i < rings; i++) {
		const lat = -90 + ((i + 0.5) * 180) / rings;
		const count = Math.max(4, Math.round(2 * rings * Math.cos(lat * RAD)));
		for (let j = 0; j < count; j++) points.push(unit60(lat, ((j + (i % 2) / 2) * 360) / count));
	}
	gridCache = { rings, points };
	return points;
}

function disc(ctx, x, y, r) {
	ctx.beginPath();
	ctx.arc(x, y, r, 0, TAU);
}

function radial(ctx, x0, y0, r0, x1, y1, r1, stops) {
	const gradient = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
	for (const [at, color] of stops) gradient.addColorStop(at, color);
	return gradient;
}

function drawSky(ctx, layout, theme) {
	const { width, height, cx, cy } = layout;
	const [inner, middle, outer] = theme.sky;
	ctx.fillStyle = radial(ctx, cx, cy, 0, cx, cy, Math.hypot(width, height) * 0.65, [
		[0, inner],
		[0.5, middle],
		[1, outer]
	]);
	ctx.fillRect(0, 0, width, height);
	let seed = 60;
	const random = () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	ctx.fillStyle = theme.star;
	const count = clamp(Math.round((width * height) / 2600), 24, 220);
	for (let i = 0; i < count; i++) {
		const x = random() * width;
		const y = random() * height;
		const size = 0.35 + random() ** 4 * 1.2;
		ctx.globalAlpha = theme.starAlpha * (0.25 + random() * 0.75) * (y < layout.split ? 0.4 : 1);
		disc(ctx, x, y, size);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
}

function tracePath(ctx, points, layout, state) {
	const plot = (point, method) => {
		const p = layout.project(point, state.relief ? fieldCm60(point, state) : 0);
		ctx[method](p.x, p.y);
	};
	let previous = null;
	let before = 0;
	for (const point of points) {
		const depth = dot(point, layout.front);
		if (previous && depth > 0 !== before > 0) {
			const t = before / (before - depth);
			const edge = previous.map((value, i) => value + (point[i] - value) * t);
			const length = Math.hypot(...edge) || 1;
			plot(
				edge.map((value) => value / length),
				depth > 0 ? 'moveTo' : 'lineTo'
			);
			if (depth > 0) plot(point, 'lineTo');
		} else if (depth > 0) {
			plot(point, previous ? 'lineTo' : 'moveTo');
		}
		previous = point;
		before = depth;
	}
}

function limbPath(ctx, layout, state) {
	ctx.beginPath();
	for (let i = 0; i < 120; i++) {
		const a = (i / 120) * TAU;
		const point = layout.east.map((e, k) => e * Math.cos(a) + layout.north[k] * Math.sin(a));
		const p = layout.project(point, fieldCm60(point, state));
		ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y);
	}
	ctx.closePath();
}

function drawDots(ctx, layout, state, theme) {
	const { front, east, north, R } = layout;
	const amplitude =
		state.mode === 'sun'
			? Math.abs(state.sun.amplitude)
			: state.mode === 'moon'
				? Math.abs(state.moon.amplitude)
				: Math.abs(state.sun.amplitude) + Math.abs(state.moon.amplitude) + Math.abs(state.offset ?? 0);
	const scale = Math.max(amplitude * 0.47, 1e-6);
	const buckets = Array.from({ length: 40 }, () => []);
	const base = clamp(R / 85, 1, 2.2);
	for (const point of gridPoints(R)) {
		const depth = dot(point, front);
		if (depth <= 0.01) continue;
		const cm = fieldCm60(point, state);
		const p = layout.project(point, cm);
		const strength = Math.min(1, Math.abs(cm) / scale);
		const lit = Math.max(0, dot(point, east) * LIGHT[0] + dot(point, north) * LIGHT[1] + depth * LIGHT[2]);
		const index = (cm < 0 ? 20 : 0) + Math.round(strength * 4) * 4 + Math.min(3, Math.floor(lit * 4));
		buckets[index].push(p.x, p.y, base * (0.65 + depth * 0.65 + strength * 0.55));
	}
	buckets.forEach((bucket, index) => {
		if (!bucket.length) return;
		const pole = index >= 20 ? theme.negative : theme.positive;
		const strength = Math.floor((index % 20) / 4) / 4;
		const mix = 0.2 + strength * 0.8;
		const color = theme.neutral.map((value, i) => value + (pole[i] - value) * mix);
		ctx.fillStyle = rgba(color, 0.52 + (index % 4) * 0.115 + strength * 0.13);
		ctx.beginPath();
		for (let i = 0; i < bucket.length; i += 3) {
			const size = bucket[i + 2];
			ctx.rect(bucket[i] - size / 2, bucket[i + 1] - size / 2, size, size);
		}
		ctx.fill();
	});
}

function drawGlobe(ctx, layout, state, theme) {
	const { cx, cy, R } = layout;
	ctx.fillStyle = radial(ctx, cx, cy, R * 0.82, cx, cy, R * 1.5, [
		[0, `rgba(${theme.halo},.38)`],
		[0.35, `rgba(${theme.halo},.14)`],
		[1, `rgba(${theme.halo},0)`]
	]);
	disc(ctx, cx, cy, R * 1.5);
	ctx.fill();

	limbPath(ctx, layout, state);
	ctx.fillStyle = radial(ctx, cx - R * 0.38, cy - R * 0.45, R * 0.05, cx, cy, R * 1.16, [
		[0, theme.body[0]],
		[0.55, theme.body[1]],
		[1, theme.body[2]]
	]);
	ctx.fill();
	drawDots(ctx, layout, state, theme);

	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	ctx.beginPath();
	for (let lon = -180; lon < 180; lon += 30) {
		tracePath(
			ctx,
			Array.from({ length: 33 }, (_, i) => unit60(-80 + i * 5, lon)),
			layout,
			state
		);
	}
	for (let lat = -60; lat <= 60; lat += 30) {
		tracePath(
			ctx,
			Array.from({ length: 73 }, (_, i) => unit60(lat, -180 + i * 5)),
			layout,
			state
		);
	}
	ctx.strokeStyle = 'rgba(235,235,255,.2)';
	ctx.lineWidth = 0.6;
	ctx.stroke();

	ctx.beginPath();
	for (const line of state.land ?? []) {
		tracePath(
			ctx,
			line.map(([lon, lat]) => unit60(lat, lon)),
			layout,
			state
		);
	}
	ctx.strokeStyle = 'rgba(255,255,255,.2)';
	ctx.lineWidth = 3;
	ctx.stroke();
	ctx.strokeStyle = 'rgba(255,255,255,.94)';
	ctx.lineWidth = clamp(R / 150, 0.8, 1.35);
	ctx.stroke();

	limbPath(ctx, layout, state);
	ctx.strokeStyle = theme.rim;
	ctx.lineWidth = 1.1;
	ctx.stroke();
}

function drawTether(ctx, layout, state, theme, name) {
	const orb = layout[name];
	const c = Math.cos(orb.theta);
	const s = Math.sin(orb.theta);
	const start = layout.R * (state.relief ? 1 + RELIEF_MAX : 1.04);
	const end = layout.R * ORBIT - orb.r - 3;
	ctx.save();
	ctx.globalAlpha = orb.depth < 0 ? 0.35 : 0.8;
	ctx.strokeStyle = theme[name];
	ctx.lineWidth = 1;
	if (end > start) {
		ctx.setLineDash([2, 4]);
		ctx.beginPath();
		ctx.moveTo(layout.cx + c * start, layout.cy - s * start);
		ctx.lineTo(layout.cx + c * end, layout.cy - s * end);
		ctx.stroke();
		ctx.setLineDash([]);
	}
	if (orb.depth > 0.02) {
		const vector = state[name].vector;
		const p = layout.project(vector, fieldCm60(vector, state));
		disc(ctx, p.x, p.y, 4.5);
		ctx.stroke();
		disc(ctx, p.x, p.y, 1.5);
		ctx.fillStyle = theme[name];
		ctx.fill();
	}
	ctx.restore();
}

function drawSun(ctx, { x, y, r }) {
	ctx.fillStyle = radial(ctx, x, y, r * 0.6, x, y, r * 2.1, [
		[0, 'rgba(255,190,80,.6)'],
		[0.4, 'rgba(255,165,55,.2)'],
		[1, 'rgba(255,150,40,0)']
	]);
	disc(ctx, x, y, r * 2.1);
	ctx.fill();
	ctx.strokeStyle = 'rgba(255,184,76,.75)';
	ctx.lineWidth = Math.max(0.8, r * 0.07);
	ctx.beginPath();
	for (let i = 0; i < 20; i++) {
		const a = (i / 20) * TAU;
		const outer = r * (i % 2 ? 1.32 : 1.52);
		ctx.moveTo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15);
		ctx.lineTo(x + Math.cos(a) * outer, y + Math.sin(a) * outer);
	}
	ctx.stroke();
	ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r, [
		[0, '#fffbe0'],
		[0.45, '#ffd566'],
		[0.85, '#ffa22e'],
		[1, '#e87713']
	]);
	disc(ctx, x, y, r);
	ctx.fill();
	ctx.fillStyle = 'rgba(226,104,14,.22)';
	for (const [dx, dy, size] of SUNSPOTS) {
		disc(ctx, x + dx * r, y + dy * r, size * r);
		ctx.fill();
	}
}

function drawMoon(ctx, layout, state) {
	const { x, y, r } = layout.moon;
	ctx.fillStyle = radial(ctx, x, y, r * 0.7, x, y, r * 1.9, [
		[0, 'rgba(170,182,255,.42)'],
		[1, 'rgba(170,182,255,0)']
	]);
	disc(ctx, x, y, r * 1.9);
	ctx.fill();
	ctx.fillStyle = '#dfe2ee';
	disc(ctx, x, y, r);
	ctx.fill();
	for (const [dx, dy, size] of CRATERS) {
		ctx.fillStyle = 'rgba(116,122,150,.42)';
		disc(ctx, x + dx * r, y + dy * r, size * r);
		ctx.fill();
		ctx.strokeStyle = 'rgba(255,255,255,.55)';
		ctx.lineWidth = Math.max(0.4, r * 0.035);
		ctx.beginPath();
		ctx.arc(x + dx * r, y + dy * r, size * r, 0.2, 2.2);
		ctx.stroke();
	}
	const lx = x + dot(state.sun.vector, layout.east) * r * 0.7;
	const ly = y - dot(state.sun.vector, layout.north) * r * 0.7;
	ctx.fillStyle = radial(ctx, lx, ly, r * 0.15, lx, ly, r * 1.75, [
		[0, 'rgba(255,255,255,.22)'],
		[0.45, 'rgba(60,66,104,.08)'],
		[1, 'rgba(22,26,58,.82)']
	]);
	disc(ctx, x, y, r);
	ctx.fill();
}

function drawBody(ctx, layout, state, theme, name) {
	const orb = layout[name];
	const active = state.hover === (name === 'sun' ? 1440 : 1441);
	ctx.save();
	ctx.globalAlpha = seriesKey(state.mode) === 'total' || state.mode === name || active ? 1 : 0.45;
	if (name === 'sun') drawSun(ctx, orb);
	else drawMoon(ctx, layout, state);
	if (active) {
		ctx.strokeStyle = theme[name];
		ctx.lineWidth = 1.5;
		disc(ctx, orb.x, orb.y, orb.r * 1.65);
		ctx.stroke();
	}
	const label = name === 'sun' ? 'Sun' : 'Moon';
	ctx.font = `600 ${layout.width < 340 ? 10 : 12}px ${FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	const half = ctx.measureText(label).width / 2 + 4;
	let y = orb.y + orb.r * 1.5 + 8;
	let x = orb.x;
	if (y > layout.height - 7) {
		const other = layout[name === 'sun' ? 'moon' : 'sun'];
		const side = other.x < orb.x ? 1 : -1;
		x += side * (orb.r * 1.4 + half);
		y = orb.y;
	}
	ctx.fillStyle = theme.text;
	ctx.fillText(label, clamp(x, half, layout.width - half), y);
	ctx.restore();
}

function drawSite(ctx, { site, R }, state, theme) {
	const { x, y } = site;
	ctx.save();
	ctx.strokeStyle = theme.rose;
	ctx.lineWidth = 1.2;
	if (!site.visible) {
		ctx.globalAlpha = 0.45;
		ctx.setLineDash([2, 3]);
		disc(ctx, x, y, 5);
		ctx.stroke();
		ctx.restore();
		return;
	}
	const active = state.hover === 1442;
	const size = clamp(R * 0.045, 4.5, 7.5) * (active ? 1.2 : 1);
	const head = y - size * 2.3;
	ctx.fillStyle = radial(ctx, x, y, 0, x, y, size * 3.2, [
		[0, 'rgba(255,105,150,.6)'],
		[1, 'rgba(255,105,150,0)']
	]);
	disc(ctx, x, y, size * 3.2);
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(x, y, size * 1.3, size * 0.6, 0, 0, TAU);
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(x, y);
	ctx.bezierCurveTo(x - size * 0.3, y - size, x - size, head + size * 0.8, x - size, head);
	ctx.arc(x, head, size, Math.PI, TAU);
	ctx.bezierCurveTo(x + size, head + size * 0.8, x + size * 0.3, y - size, x, y);
	ctx.closePath();
	ctx.fillStyle = theme.rose;
	ctx.fill();
	ctx.strokeStyle = '#fff';
	ctx.lineWidth = active ? 1.6 : 1;
	ctx.stroke();
	disc(ctx, x, head, size * 0.36);
	ctx.fillStyle = '#fff';
	ctx.fill();
	ctx.restore();
}

function sample(rows, minute, key) {
	if (minute <= rows[0].minute) return rows[0][key];
	for (let i = 1; i < rows.length; i++) {
		const a = rows[i - 1];
		const b = rows[i];
		if (minute <= b.minute) {
			return a[key] + ((b[key] - a[key]) * (minute - a.minute)) / (b.minute - a.minute || 1);
		}
	}
	return rows[rows.length - 1][key];
}

function chartScale(rows, height) {
	let low = 0;
	let high = 0;
	for (const row of rows) {
		low = Math.min(low, row.total, row.sun, row.moon);
		high = Math.max(high, row.total, row.sun, row.moon);
	}
	if (high - low < 1e-6) [low, high] = [-1, 1];
	const raw = (high - low) / clamp(Math.floor(height / 18), 2, 5);
	const power = 10 ** Math.floor(Math.log10(raw));
	const ratio = raw / power;
	const step = (ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 5 ? 5 : 10) * power;
	return { step, low: Math.floor(low / step), high: Math.ceil(high / step) };
}

function signed(value, digits) {
	const text = Math.abs(value).toFixed(digits);
	return Number(text) === 0 ? text : `${value < 0 ? '−' : '+'}${text}`;
}

function drawPill(ctx, text, x, y, chart, theme) {
	ctx.font = `600 10px ${FONT}`;
	const width = ctx.measureText(text).width + 12;
	const left = clamp(x + 9 + width > chart.right ? x - 9 - width : x + 9, 2, Math.max(2, chart.right - width));
	const top = clamp(y - 8, 1, Math.max(1, chart.bottom - 16));
	ctx.beginPath();
	if (ctx.roundRect) ctx.roundRect(left, top, width, 16, 5);
	else ctx.rect(left, top, width, 16);
	ctx.fillStyle = theme.pill;
	ctx.fill();
	ctx.strokeStyle = theme.pillEdge;
	ctx.lineWidth = 0.8;
	ctx.stroke();
	ctx.fillStyle = theme.text;
	ctx.textAlign = 'left';
	ctx.textBaseline = 'middle';
	ctx.fillText(text, left + 6, top + 8.5);
}

function drawChart(ctx, layout, state, theme) {
	const { chart } = layout;
	const rows = state.rows ?? [];
	const key = seriesKey(state.mode);
	const height = chart.bottom - chart.top;
	const scale = chartScale(rows, height);
	const X = (minute) => chart.left + (minute / DAY) * (chart.right - chart.left);
	const Y = (cm) => chart.bottom - ((cm / scale.step - scale.low) / (scale.high - scale.low)) * height;
	const zero = Y(0);
	const digits = Math.max(0, -Math.floor(Math.log10(scale.step) + 1e-9));
	const segment = (x1, y1, x2, y2) => {
		ctx.beginPath();
		ctx.moveTo(x1, y1);
		ctx.lineTo(x2, y2);
		ctx.stroke();
	};

	ctx.save();
	ctx.lineWidth = 1;
	ctx.font = `500 ${layout.width < 340 ? 9 : 10}px ${FONT}`;
	ctx.textBaseline = 'middle';
	const level = (index) => {
		const y = Y(index * scale.step);
		ctx.strokeStyle = index === 0 ? theme.zero : theme.rule;
		segment(chart.left, y, chart.right, y);
		ctx.fillStyle = index === 0 ? theme.text : theme.muted;
		ctx.textAlign = 'right';
		ctx.fillText(`${signed(index * scale.step, digits)} cm`, chart.left - 5, y);
	};
	level(0);
	for (const direction of [-1, 1]) {
		let last = zero;
		const end = direction < 0 ? -scale.low : scale.high;
		for (let i = 1; i <= end; i++) {
			const y = Y(direction * i * scale.step);
			if (Math.abs(y - last) < 11) continue;
			level(direction * i);
			last = y;
		}
	}
	for (let hour = 0; hour <= 24; hour += 6) {
		const x = X(hour * 60);
		ctx.strokeStyle = theme.rule;
		segment(x, chart.top, x, chart.bottom + 3);
		ctx.fillStyle = theme.muted;
		ctx.textAlign = 'center';
		ctx.fillText(state.ticks?.[hour / 6] ?? String(hour).padStart(2, '0'), x, chart.bottom + 10);
	}
	if (!rows.length) {
		ctx.restore();
		return;
	}

	const line = (name) => {
		ctx.beginPath();
		rows.forEach((row, i) => ctx[i ? 'lineTo' : 'moveTo'](X(row.minute), Y(row[name])));
	};
	line(key);
	ctx.lineTo(X(rows[rows.length - 1].minute), zero);
	ctx.lineTo(X(rows[0].minute), zero);
	ctx.closePath();
	const fill = ctx.createLinearGradient(0, chart.top, 0, chart.bottom);
	const at = clamp((zero - chart.top) / height, 0, 1);
	fill.addColorStop(0, rgba(theme.positive, 0.42));
	fill.addColorStop(at, rgba(theme.positive, 0.05));
	fill.addColorStop(at, rgba(theme.negative, 0.05));
	fill.addColorStop(1, rgba(theme.negative, 0.42));
	ctx.fillStyle = fill;
	ctx.fill();

	ctx.lineJoin = 'round';
	for (const name of ['sun', 'moon', 'total'].filter((item) => item !== key)) {
		line(name);
		ctx.globalAlpha = 0.45;
		ctx.strokeStyle = theme[name];
		ctx.lineWidth = 1;
		ctx.stroke();
	}
	line(key);
	ctx.strokeStyle = theme[key];
	ctx.globalAlpha = 0.18;
	ctx.lineWidth = 6;
	ctx.stroke();
	ctx.globalAlpha = 1;
	ctx.lineWidth = 2;
	ctx.stroke();

	const marker = (minute, selected) => {
		const x = X(minute);
		const value = sample(rows, minute, key);
		const y = Y(value);
		ctx.strokeStyle = theme[key];
		ctx.lineWidth = 1;
		ctx.globalAlpha = selected ? 0.55 : 0.4;
		ctx.setLineDash(selected ? [] : [2, 3]);
		segment(x, chart.top, x, chart.bottom);
		ctx.setLineDash([]);
		if (selected) {
			ctx.globalAlpha = 0.25;
			ctx.fillStyle = theme[key];
			disc(ctx, x, y, 8);
			ctx.fill();
		}
		ctx.globalAlpha = 1;
		ctx.fillStyle = theme.bead;
		disc(ctx, x, y, selected ? 4 : 3);
		ctx.fill();
		ctx.lineWidth = 1.8;
		ctx.stroke();
		return { x, y, value };
	};
	const { hover } = state;
	const hovering = typeof hover === 'number' && hover >= 0 && hover < DAY;
	const selected = marker(clamp(state.minute, 0, DAY), true);
	if (hovering) {
		const point = marker(hover, false);
		const whole = Math.floor(hover);
		const time =
			state.clockAt?.(whole) ??
			[Math.floor(whole / 60), whole % 60].map((n) => String(n).padStart(2, '0')).join(':');
		drawPill(ctx, `${time}  ${signed(point.value, 1)} cm`, point.x, point.y, chart, theme);
	} else {
		drawPill(ctx, `${signed(selected.value, 1)} cm`, selected.x, selected.y, chart, theme);
	}
	ctx.restore();
}

export function tide60(canvas, state) {
	const width = canvas.clientWidth;
	const height = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(width > 0) || !(height > 0)) return () => -1;
	const ratio = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const pixelWidth = Math.round(width * ratio);
	const pixelHeight = Math.round(height * ratio);
	if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
	if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
	ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
	ctx.globalAlpha = 1;
	ctx.clearRect(0, 0, width, height);

	const theme = state.dark ? THEMES.dark : THEMES.light;
	const layout = layout60(width, height, state);
	drawSky(ctx, layout, theme);
	drawGlobe(ctx, layout, state, theme);
	for (const name of ['sun', 'moon']) drawTether(ctx, layout, state, theme, name);
	const order = layout.sun.depth < layout.moon.depth ? ['sun', 'moon'] : ['moon', 'sun'];
	for (const name of order) drawBody(ctx, layout, state, theme, name);
	drawSite(ctx, layout, state, theme);
	drawChart(ctx, layout, state, theme);
	return hitTester(layout);
}
