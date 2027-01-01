// tower45.mjs: V45 daylight life tower. Birth is at the base and later days rise.
// The three helpers after the constants are exported for geometry tests.

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const MAX_RINGS = 800;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

const DARK = {
	sky: ['#070d1e', '#0e1830'],
	sea: ['#1d3154', '#0b1429'],
	cool: [112, 148, 204],
	warm: [255, 206, 108],
	line: [226, 200, 142],
	text: [214, 205, 184],
	mute: [142, 156, 184],
	rose: [255, 118, 158],
	hover: [255, 246, 220]
};
const LIGHT = {
	sky: ['#fbf7ec', '#f1e8d5'],
	sea: ['#f5ecd9', '#dccdaf'],
	cool: [92, 116, 152],
	warm: [170, 108, 26],
	line: [126, 92, 44],
	text: [92, 70, 40],
	mute: [128, 122, 112],
	rose: [190, 46, 92],
	hover: [74, 50, 18]
};

/** Evenly spaced day indices, always including the first and last day. */
export function sample45(n, max = MAX_RINGS) {
	if (n <= max) return Array.from({ length: n }, (_, i) => i);
	return Array.from({ length: max }, (_, i) => Math.round((i * (n - 1)) / (max - 1)));
}

/** Ring radius for minutes of daylight. Unknown days get a neutral middle width. */
export function radius45(minutes, R) {
	if (!Number.isFinite(minutes)) return R * 0.48;
	return R * (0.14 + 0.86 * Math.pow(clamp(minutes, 0, 1440) / 1440, 1.3));
}

/** Tower geometry in CSS pixels. y(i) and index(y) are exact inverses for whole days. */
export function layout45(w, h, tilt, n) {
	const t = clamp(num(tilt, 20), 15, 80) * RAD;
	const squash = Math.sin(t);
	const cx = w / 2;
	const R = Math.min(w * 0.38, h * 0.28);
	const ground = h * 0.87;
	const top = 18 + R * squash;
	const bottom = ground - 10 - R * squash * 0.65;
	const room = Math.max(20, bottom - top);
	const last = Math.max(0, n - 1);
	const height = Math.min(room * (0.7 + 0.3 * Math.cos(t)), last * 24);
	const base = bottom - (room - height) / 2;
	const pad = 10 + R * squash * 0.65;
	const y = (i) => base - (last ? (i / last) * height : 0);
	const index = (py) => (last ? clamp(Math.round(((base - py) / height) * last), 0, last) : 0);
	const hit = (px, py) => {
		if (!n || !Number.isFinite(px) || !Number.isFinite(py)) return -1;
		if (Math.abs(px - cx) > R + 24) return -1;
		if (py > base + pad || py < base - height - pad) return -1;
		return index(py);
	};
	return { t, squash, cx, R, ground, height, base, y, index, hit };
}

function drawEarth(ctx, g, w, h, pal, { land, lat, lng, roll }) {
	const E = Math.min(w * 0.6, h * 0.55);
	const cosT = Math.cos(g.t);
	const cy = g.ground + E * cosT; // puts the chart location exactly under the tower
	const sinLat = Math.sin(lat * RAD),
		cosLat = Math.cos(lat * RAD);
	const sinR = Math.sin(roll),
		cosR = Math.cos(roll);
	const project = (lon, la) => {
		const d = (lon - lng) * RAD,
			c = Math.cos(la * RAD),
			s = Math.sin(la * RAD);
		const east = c * Math.sin(d);
		const north = s * cosLat - c * sinLat * Math.cos(d);
		const up = s * sinLat + c * cosLat * Math.cos(d);
		const x = east * cosR - north * sinR;
		const away = east * sinR + north * cosR;
		return [g.cx + E * x, cy - E * (up * cosT + away * g.squash), up * g.squash - away * cosT];
	};
	const trace = (points) => {
		let pen = false;
		for (const [lon, la] of points) {
			const [x, y, depth] = project(lon, la);
			if (depth <= 0) {
				pen = false;
				continue;
			}
			if (pen) ctx.lineTo(x, y);
			else ctx.moveTo(x, y);
			pen = true;
		}
	};

	ctx.save();
	ctx.beginPath();
	ctx.arc(g.cx, cy, E, 0, TAU);
	const sea = ctx.createRadialGradient(g.cx, g.ground, 0, g.cx, g.ground, E * 1.3);
	sea.addColorStop(0, pal.sea[0]);
	sea.addColorStop(1, pal.sea[1]);
	ctx.fillStyle = sea;
	ctx.fill();
	ctx.strokeStyle = rgba(pal.line, 0.4);
	ctx.lineWidth = 1;
	ctx.stroke();
	ctx.clip();

	ctx.beginPath();
	for (let lon = -180; lon < 180; lon += 30) {
		trace(Array.from({ length: 33 }, (_, i) => [lon, -80 + i * 5]));
	}
	for (let la = -60; la <= 60; la += 30) {
		trace(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, la]));
	}
	ctx.strokeStyle = rgba(pal.mute, 0.14);
	ctx.lineWidth = 0.6;
	ctx.stroke();

	ctx.beginPath();
	for (const coast of land) trace(coast);
	ctx.strokeStyle = rgba(pal.line, 0.58);
	ctx.lineWidth = 0.9;
	ctx.stroke();

	// A pool of light on the ground beneath the floating base.
	ctx.translate(g.cx, g.ground);
	ctx.scale(1, g.squash);
	const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, g.R * 0.8);
	pool.addColorStop(0, rgba(pal.warm, 0.38));
	pool.addColorStop(1, rgba(pal.warm, 0));
	ctx.fillStyle = pool;
	ctx.beginPath();
	ctx.arc(0, 0, g.R * 0.8, 0, TAU);
	ctx.fill();
	ctx.restore();

	ctx.fillStyle = rgba(pal.warm, 1);
	ctx.beginPath();
	ctx.arc(g.cx, g.ground, 2.2, 0, TAU);
	ctx.fill();
}

// Every day contributes to this envelope, so centuries keep their true seasonal
// range even when 800 sampled rings are too sparse to resolve each year.
function drawEnvelope(ctx, g, days, pal) {
	const n = days.length;
	if (n < 3) return;
	const count = Math.min(n, Math.max(2, Math.ceil(g.height)));
	const lo = new Array(count).fill(Infinity);
	const hi = new Array(count).fill(-Infinity);
	for (let i = 0; i < n; i++) {
		const m = days[i].minutes;
		if (!Number.isFinite(m)) continue;
		const b = Math.floor((i * count) / n);
		if (m < lo[b]) lo[b] = m;
		if (m > hi[b]) hi[b] = m;
	}
	const yOf = (b) => g.y((b / (count - 1)) * (n - 1));
	const shape = (values, from, to) => {
		ctx.beginPath();
		for (let b = from; b < to; b++) {
			const x = g.cx + radius45(values[b], g.R);
			if (b === from) ctx.moveTo(x, yOf(b));
			else ctx.lineTo(x, yOf(b));
		}
		for (let b = to - 1; b >= from; b--) ctx.lineTo(g.cx - radius45(values[b], g.R), yOf(b));
		ctx.closePath();
	};
	for (let from = 0; from < count; from++) {
		if (hi[from] < 0) continue;
		let to = from;
		while (to < count && hi[to] >= 0) to++;
		shape(lo, from, to);
		ctx.fillStyle = rgba(pal.cool, 0.08);
		ctx.fill();
		shape(hi, from, to);
		ctx.fillStyle = rgba(pal.warm, 0.07);
		ctx.fill();
		ctx.strokeStyle = rgba(pal.warm, 0.3);
		ctx.lineWidth = 0.7;
		ctx.stroke();
		from = to;
	}
}

function drawRings(ctx, g, days, pal, dark, noon) {
	const picks = sample45(days.length);
	const gap = picks.length > 1 ? g.height / (picks.length - 1) : 24;
	const alpha = clamp(0.13 + gap * 0.09, 0.13, 0.8) * (dark ? 0.68 : 0.96);
	const rings = picks.map((i) => {
		const m = days[i].minutes;
		const known = Number.isFinite(m);
		const warmth = known ? clamp((m - 440) / 500, 0, 1) : 0;
		return { y: g.y(i), r: radius45(m, g.R), known, color: known ? mix(pal.cool, pal.warm, warmth) : pal.mute };
	});
	const arc = (ring, from, to, a, width) => {
		ctx.setLineDash(ring.known ? [] : [2, 5]);
		ctx.strokeStyle = rgba(ring.color, Math.min(1, ring.known ? a : a * 0.6));
		ctx.lineWidth = width;
		ctx.beginPath();
		ctx.ellipse(g.cx, ring.y, ring.r, ring.r * g.squash, 0, from, to);
		ctx.stroke();
	};

	ctx.save();
	if (dark) ctx.globalCompositeOperation = 'lighter';
	for (const ring of rings) arc(ring, Math.PI, TAU, alpha * 0.55, 0.7);
	ctx.setLineDash([]);
	ctx.strokeStyle = rgba(pal.line, 0.5);
	ctx.lineWidth = 0.8;
	ctx.beginPath();
	ctx.moveTo(g.cx, g.base - g.height - 12);
	ctx.lineTo(g.cx, g.ground);
	ctx.stroke();
	for (const ring of rings) arc(ring, 0, Math.PI, alpha, 0.9);
	// The noon-facing side catches the light, which also makes roll visible.
	for (const ring of rings) if (ring.known) arc(ring, noon - 0.5, noon + 0.5, alpha * 0.8, 1.2);
	ctx.restore();
}

function drawLabels(ctx, g, days, w, pal) {
	const first = num(days[0].age, 0);
	const final = num(days[days.length - 1].age, first);
	const span = final - first;
	const steps = span >= 10 ? [10, 20, 50, 100, 200] : [1, 2, 5];
	const step = steps.find((s) => (s / Math.max(span, 1e-9)) * g.height >= 26) ?? steps[steps.length - 1];
	const right = Math.min(w - 10, g.cx + g.R + 34);
	ctx.font = '500 11px ui-sans-serif, system-ui, sans-serif';
	ctx.textAlign = 'right';
	ctx.textBaseline = 'middle';
	ctx.lineWidth = 0.7;
	for (let age = Math.ceil(first / step) * step; age <= final; age += step) {
		let lo = 0,
			hi = days.length - 1;
		while (lo < hi) {
			const mid = (lo + hi) >> 1;
			if (days[mid].age < age) lo = mid + 1;
			else hi = mid;
		}
		const y = g.y(lo);
		const from = g.cx + radius45(days[lo].minutes, g.R) + 6;
		if (from < right - 24) {
			ctx.strokeStyle = rgba(pal.line, 0.24);
			ctx.beginPath();
			ctx.moveTo(from, y);
			ctx.lineTo(right - 24, y);
			ctx.stroke();
		}
		ctx.fillStyle = rgba(pal.text, 0.86);
		ctx.fillText(String(age), right, y);
	}
}

function drawMarker(ctx, g, days, i, color, noon, strong) {
	if (!Number.isInteger(i) || !days[i]) return;
	const y = g.y(i),
		r = radius45(days[i].minutes, g.R);
	ctx.save();
	ctx.setLineDash(Number.isFinite(days[i].minutes) ? [] : [3, 4]);
	ctx.strokeStyle = rgba(color, strong ? 1 : 0.75);
	ctx.lineWidth = strong ? 2 : 1.2;
	ctx.shadowColor = rgba(color, 0.9);
	ctx.shadowBlur = strong ? 14 : 5;
	ctx.beginPath();
	ctx.ellipse(g.cx, y, r, r * g.squash, 0, 0, TAU);
	ctx.stroke();
	if (strong) {
		ctx.fillStyle = rgba(color, 1);
		ctx.beginPath();
		ctx.arc(g.cx + r * Math.cos(noon), y + r * g.squash * Math.sin(noon), 4, 0, TAU);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(g.cx, y, 2, 0, TAU);
		ctx.fill();
	}
	ctx.restore();
}

/** Draws the tower and returns hit(x, y): a day index, or -1 outside the tower. */
export function tower45(canvas, options = {}) {
	const { dark = true, selected = -1, hover = -1 } = options;
	const days = options.days ?? [];
	const lat = num(options.lat, 0),
		lng = num(options.lng, 0);
	const roll = num(options.roll, 0) * RAD;
	const w = canvas.clientWidth,
		h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w > 0) || !(h > 0)) return () => -1;

	const dpr = clamp(num(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(w * dpr),
		bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);

	const pal = dark ? DARK : LIGHT;
	const g = layout45(w, h, options.tilt, days.length);
	const noon = Math.PI / 2 - roll + (lat < 0 ? Math.PI : 0);

	ctx.clearRect(0, 0, w, h);
	const sky = ctx.createLinearGradient(0, 0, 0, h);
	sky.addColorStop(0, pal.sky[0]);
	sky.addColorStop(1, pal.sky[1]);
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);
	drawEarth(ctx, g, w, h, pal, { land: options.land ?? [], lat, lng, roll });
	if (!days.length) return () => -1;

	const mid = g.base - g.height / 2;
	const reach = Math.max(g.R, g.height / 2) * 1.25;
	const halo = ctx.createRadialGradient(g.cx, mid, 0, g.cx, mid, reach);
	halo.addColorStop(0, rgba(pal.warm, dark ? 0.13 : 0.1));
	halo.addColorStop(1, rgba(pal.warm, 0));
	ctx.fillStyle = halo;
	ctx.fillRect(0, 0, w, h);

	drawEnvelope(ctx, g, days, pal);
	drawRings(ctx, g, days, pal, dark, noon);
	drawLabels(ctx, g, days, w, pal);
	if (hover !== selected) drawMarker(ctx, g, days, hover, pal.hover, noon, false);
	drawMarker(ctx, g, days, selected, pal.rose, noon, true);
	return g.hit;
}
