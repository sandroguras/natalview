// panorama76.mjs
// hover and selected are indices into marks (null or -1 = none). Optional extra: cardinals, 8 localized names from north.
const RAD = Math.PI / 180;
const EDGE = 4;
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const BODIES = {
	sun: '☉',
	moon: '☽',
	mercury: '☿',
	venus: '♀',
	mars: '♂',
	jupiter: '♃',
	saturn: '♄',
	uranus: '♅',
	neptune: '♆',
	pluto: '♇'
};
const THEMES = {
	dark: {
		sky: ['#070a22', '#11153d', '#252656'],
		star: '#eef1ff',
		grid: 'rgba(160,174,235,.17)',
		belt: 'rgba(190,170,255,.12)',
		edge: 'rgba(215,200,255,.3)',
		line: 'rgba(240,220,165,.45)',
		sign: '#d9cdf5',
		ground: 'rgba(5,6,19,.52)',
		horizon: '#ffe6a6',
		core: '#fffaf0',
		text: '#f5f1e6',
		pill: 'rgba(13,16,43,.8)',
		focus: '#2b2c5e',
		rose: '#ff8fae',
		accent: '#ffe09a',
		halo: '#090c26',
		body: '#d9b978'
	},
	light: {
		sky: ['#efe3ca', '#f7efde', '#fdf8ed'],
		star: '#76592f',
		grid: 'rgba(118,88,44,.19)',
		belt: 'rgba(168,120,58,.14)',
		edge: 'rgba(134,94,42,.36)',
		line: 'rgba(134,94,42,.5)',
		sign: '#74522a',
		ground: 'rgba(188,163,122,.4)',
		horizon: '#c08a2d',
		core: '#fff7dc',
		text: '#38291a',
		pill: 'rgba(255,251,241,.86)',
		focus: '#fff3d3',
		rose: '#b23c62',
		accent: '#99661b',
		halo: '#fbf4e5',
		body: '#a8793a'
	}
};

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const number = (n, fallback) => (Number.isFinite(n) ? n : fallback);
const valid = (p) => Boolean(p) && Number.isFinite(p.az) && Number.isFinite(p.alt);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const overlaps = (a, b, gap = 0) =>
	a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y;
const contains = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

function vector(az, alt) {
	const c = Math.cos(alt * RAD);
	return [c * Math.sin(az * RAD), c * Math.cos(az * RAD), Math.sin(alt * RAD)];
}

function normalize(v, fallback) {
	const length = Math.hypot(...v);
	return length > 1e-9 ? v.map((n) => n / length) : fallback;
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function offset(v, normal, degrees) {
	const c = Math.cos(degrees * RAD);
	const s = Math.sin(degrees * RAD);
	return v.map((n, i) => n * c + normal[i] * s);
}

function segmentDistance(x, y, a, b) {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
	return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
}

export function projector76(w, h, roll = 0, tilt = 0, zoom = 1) {
	const r = (((number(roll, 0) % 360) + 360) % 360) * RAD;
	const t = clamp(number(tilt, 0), -90, 90) * RAD;
	const scale = ((Math.min(w, h) / 2) * clamp(number(zoom, 1), 0.55, 2.5)) / (2 * Math.tan(26.25 * RAD));
	const forward = [Math.cos(t) * Math.sin(r), Math.cos(t) * Math.cos(r), Math.sin(t)];
	const right = [Math.cos(r), -Math.sin(r), 0];
	const up = [-Math.sin(t) * Math.sin(r), -Math.sin(t) * Math.cos(r), Math.cos(t)];
	// Beyond this distance a point is far outside the canvas, so paths break there.
	const limit = Math.hypot(w, h) * 1.5 + scale * 4;
	const projectVector = (v) => {
		const depth = 1 + dot(v, forward);
		if (depth < 1e-6) return null;
		const k = (2 * scale) / depth;
		return { x: w / 2 + k * dot(v, right), y: h / 2 - k * dot(v, up) };
	};
	const near = (v) => {
		const p = projectVector(v);
		return p && Math.hypot(p.x - w / 2, p.y - h / 2) < limit ? p : null;
	};
	return { scale, tilt: t, projectVector, near, project: (az, alt) => projectVector(vector(az, alt)) };
}

function strokeVectors(ctx, view, vectors) {
	let open = false;
	ctx.beginPath();
	for (const v of vectors) {
		const p = view.near(v);
		if (!p) open = false;
		else if (open) ctx.lineTo(p.x, p.y);
		else {
			ctx.moveTo(p.x, p.y);
			open = true;
		}
	}
	ctx.stroke();
}

// The horizon is a circle in this projection. Very large circles are sampled across the canvas instead.
function horizonPath(ctx, view, w, h, fill) {
	const s = Math.sin(view.tilt);
	const radius = Math.abs(s) > 1e-5 ? (2 * view.scale) / Math.abs(s) : Infinity;
	ctx.beginPath();
	if (radius < 2 * Math.max(w, h)) {
		if (fill && s > 0) ctx.rect(0, 0, w, h);
		const cy = h / 2 - (2 * view.scale) / Math.tan(view.tilt);
		ctx.moveTo(w / 2 + radius, cy);
		ctx.arc(w / 2, cy, radius, 0, Math.PI * 2);
		ctx.closePath();
		return;
	}
	const cy = radius === Infinity ? 0 : h / 2 - (2 * view.scale) / Math.tan(view.tilt);
	for (let i = 0; i <= 96; i++) {
		const x = -10 + ((w + 20) * i) / 96;
		const rise = radius === Infinity ? 0 : Math.sqrt(radius * radius - (x - w / 2) ** 2);
		const y = radius === Infinity ? h / 2 : cy + Math.sign(s) * rise;
		if (i) ctx.lineTo(x, y);
		else ctx.moveTo(x, y);
	}
	if (fill) {
		// Keep the closing edge below both the canvas and the curve.
		ctx.lineTo(w + 10, h * 4 + w * 2);
		ctx.lineTo(-10, h * 4 + w * 2);
		ctx.closePath();
	}
}

function drawGrid(ctx, view, theme) {
	ctx.strokeStyle = theme.grid;
	ctx.lineWidth = 0.7;
	for (let alt = -75; alt <= 75; alt += 15) {
		if (alt)
			strokeVectors(
				ctx,
				view,
				Array.from({ length: 121 }, (_, i) => vector(i * 3, alt))
			);
	}
	for (let az = 0; az < 360; az += 15) {
		const end = az % 45 ? 75 : 87;
		strokeVectors(
			ctx,
			view,
			Array.from({ length: (end * 2) / 3 + 1 }, (_, i) => vector(az, i * 3 - end))
		);
	}
}

function beltFrame(belt) {
	if (belt.length < 361 || !belt.every(valid)) return [];
	const points = belt.map((p) => vector(p.az, p.alt));
	const last = points.length - 1;
	return points.map((v, i) => {
		const a = points[i ? i - 1 : last - 1];
		const b = points[i < last ? i + 1 : 1];
		const normal = normalize(
			cross(
				v,
				b.map((n, j) => n - a[j])
			),
			[0, 0, 1]
		);
		return { v, normal };
	});
}

function drawBelt(ctx, view, frame, theme) {
	const sides = frame.map(({ v, normal }) => [view.near(offset(v, normal, 7)), view.near(offset(v, normal, -7))]);
	let run = [];
	const flush = () => {
		if (run.length > 1) {
			ctx.beginPath();
			run.forEach(([p], i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
			for (let i = run.length - 1; i >= 0; i--) ctx.lineTo(run[i][1].x, run[i][1].y);
			ctx.closePath();
			ctx.fill();
		}
		run = [];
	};
	ctx.fillStyle = theme.belt;
	for (const pair of sides) {
		if (pair[0] && pair[1]) run.push(pair);
		else flush();
	}
	flush();
	ctx.strokeStyle = theme.edge;
	ctx.lineWidth = 0.8;
	for (const side of [7, -7])
		strokeVectors(
			ctx,
			view,
			frame.map((f) => offset(f.v, f.normal, side))
		);
	ctx.strokeStyle = theme.line;
	for (let i = 0; i < 360; i += 10) {
		const { v, normal } = frame[i];
		const spans =
			i % 30
				? [
						[5.8, 7],
						[-7, -5.8]
					]
				: [[-7, 7]];
		ctx.lineWidth = i % 30 ? 0.6 : 1.1;
		for (const [a, b] of spans) strokeVectors(ctx, view, [offset(v, normal, a), offset(v, normal, b)]);
	}
}

function drawSigns(ctx, view, frame, belt, signs, markers, taken, w, h, theme) {
	const boxes = [];
	ctx.fillStyle = theme.sign;
	for (let sign = 0; sign < 12; sign++) {
		const name = String(signs[sign] ?? '');
		const start = view.near(frame[sign * 30 + 3].v);
		const end = view.near(frame[sign * 30 + 27].v);
		if (!name || !start || !end) continue;
		const room = Math.hypot(end.x - start.x, end.y - start.y);
		let chosen = null;
		for (const size of [13, 11, 9]) {
			ctx.font = `500 ${size}px ${FONT}`;
			const width = ctx.measureText(name).width;
			if (width > room) continue;
			for (const step of [15, 12, 18, 9, 21]) {
				const i = sign * 30 + step;
				const p = view.near(frame[i].v);
				const a = view.near(frame[i - 2].v);
				const b = view.near(frame[i + 2].v);
				if (!p || !a || !b) continue;
				let angle = Math.atan2(b.y - a.y, b.x - a.x);
				if (angle > Math.PI / 2) angle -= Math.PI;
				if (angle < -Math.PI / 2) angle += Math.PI;
				const c = Math.abs(Math.cos(angle));
				const s = Math.abs(Math.sin(angle));
				const ex = (c * width + s * size) / 2 + 1;
				const ey = (s * width + c * size) / 2 + 1;
				const box = { x: p.x - ex, y: p.y - ey, w: ex * 2, h: ey * 2 };
				if (box.x < EDGE || box.y < EDGE || box.x + box.w > w - EDGE || box.y + box.h > h - EDGE) continue;
				if (taken.some((other) => overlaps(box, other, 2))) continue;
				const clear = !markers.some((m) => overlaps(box, m.box));
				if (!chosen || (clear && !chosen.clear)) chosen = { p, angle, size, box, clear, alt: belt[i].alt };
				if (clear) break;
			}
			if (chosen) break;
		}
		if (!chosen) continue;
		ctx.save();
		ctx.globalAlpha = chosen.alt < 0 ? 0.5 : 0.88;
		ctx.font = `500 ${chosen.size}px ${FONT}`;
		ctx.translate(chosen.p.x, chosen.p.y);
		ctx.rotate(chosen.angle);
		ctx.fillText(name, 0, 0);
		ctx.restore();
		boxes.push(chosen.box);
	}
	return boxes;
}

function drawCardinals(ctx, view, names, w, h, theme) {
	const boxes = [];
	names.slice(0, 8).forEach((name, i) => {
		const p = view.near(vector(i * 45, 0));
		const below = view.near(vector(i * 45, -3));
		if (!p || !below) return;
		const length = Math.hypot(below.x - p.x, below.y - p.y) || 1;
		const dx = (below.x - p.x) / length;
		const dy = (below.y - p.y) / length;
		ctx.font = `${i % 2 ? 500 : 700} ${i % 2 ? 11 : 14}px ${FONT}`;
		const width = ctx.measureText(name).width + 6;
		for (const side of [15, -15]) {
			const box = { x: p.x + dx * side - width / 2, y: p.y + dy * side - 9, w: width, h: 18 };
			if (box.x < EDGE || box.y < EDGE || box.x + box.w > w - EDGE || box.y + box.h > h - EDGE) continue;
			if (boxes.some((other) => overlaps(box, other, 2))) continue;
			ctx.strokeStyle = theme.horizon;
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(p.x - dx * 4, p.y - dy * 4);
			ctx.lineTo(p.x + dx * 4, p.y + dy * 4);
			ctx.stroke();
			ctx.strokeStyle = theme.halo;
			ctx.lineWidth = 3;
			ctx.strokeText(name, box.x + width / 2, box.y + 9);
			ctx.fillStyle = theme.accent;
			ctx.fillText(name, box.x + width / 2, box.y + 9);
			boxes.push(box);
			break;
		}
	});
	return boxes;
}

function bodyKind(mark) {
	const glyph = String(mark.glyph ?? '').replace(/[\uFE0E\uFE0F]/g, '');
	const name = String(mark.name ?? '').toLowerCase();
	return Object.keys(BODIES).find((key) => BODIES[key] === glyph || key === name) ?? '';
}

function drawGlobe(ctx, item, theme) {
	const { x, y, r, mark, focus, below } = item;
	const kind = bodyKind(mark);
	const alpha = below && !focus ? 0.6 : 1;
	const disc = (px, py, radius) => {
		ctx.beginPath();
		ctx.arc(px, py, radius, 0, Math.PI * 2);
	};
	const tint = () => {
		ctx.fillStyle = theme.body;
		if (mark.color) ctx.fillStyle = mark.color;
	};
	const ring = (from, to) => {
		ctx.strokeStyle = theme.body;
		if (mark.color) ctx.strokeStyle = mark.color;
		ctx.lineWidth = kind === 'saturn' ? r * 0.28 : 1;
		ctx.beginPath();
		ctx.ellipse(x, y, r * 1.75, r * 0.5, kind === 'saturn' ? -0.35 : 1.2, from, to);
		ctx.stroke();
	};
	const ringed = kind === 'saturn' || kind === 'uranus';
	ctx.save();
	tint();
	const reach = kind === 'sun' ? 1.7 : 1;
	for (let i = 5; i > 0; i--) {
		ctx.globalAlpha = alpha * (focus ? 0.1 : 0.06);
		disc(x, y, r + i * r * 0.28 * reach);
		ctx.fill();
	}
	ctx.globalAlpha = alpha;
	if (ringed) ring(Math.PI, Math.PI * 2);
	tint();
	disc(x, y, r);
	ctx.fill();
	ctx.save();
	disc(x, y, r);
	ctx.clip();
	if (kind === 'jupiter' || kind === 'saturn' || kind === 'venus') {
		ctx.fillStyle = kind === 'venus' ? 'rgba(255,255,255,.2)' : 'rgba(92,50,25,.3)';
		for (const [at, size] of [
			[-0.62, 0.17],
			[-0.2, 0.22],
			[0.3, 0.16],
			[0.66, 0.2]
		]) {
			ctx.fillRect(x - r, y + at * r, r * 2, size * r);
		}
	}
	if (kind === 'moon' || kind === 'mercury' || kind === 'pluto') {
		ctx.fillStyle = 'rgba(55,55,75,.24)';
		for (const [cx, cy, size] of [
			[-0.3, -0.2, 0.25],
			[0.3, 0.2, 0.3],
			[-0.15, 0.55, 0.17],
			[0.35, -0.5, 0.14]
		]) {
			disc(x + cx * r, y + cy * r, size * r);
			ctx.fill();
		}
	}
	if (kind === 'jupiter' || kind === 'mars' || kind === 'neptune') {
		ctx.fillStyle = kind === 'jupiter' ? 'rgba(165,55,30,.6)' : 'rgba(255,255,255,.5)';
		ctx.beginPath();
		if (kind === 'jupiter') ctx.ellipse(x + r * 0.35, y + r * 0.22, r * 0.26, r * 0.15, 0, 0, Math.PI * 2);
		else ctx.ellipse(x, y - r * 0.9, r * 0.5, r * 0.22, 0, 0, Math.PI * 2);
		ctx.fill();
	}
	const shade = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.08);
	shade.addColorStop(0, 'rgba(255,255,255,.8)');
	shade.addColorStop(0.35, 'rgba(255,255,255,.12)');
	shade.addColorStop(1, kind === 'sun' ? 'rgba(255,125,20,.3)' : 'rgba(8,8,35,.65)');
	ctx.fillStyle = shade;
	ctx.fillRect(x - r, y - r, r * 2, r * 2);
	ctx.restore();
	if (ringed) ring(0, Math.PI);
	if (!kind && mark.glyph) {
		ctx.font = `600 ${Math.round(r * 1.35)}px ${FONT}`;
		ctx.strokeStyle = 'rgba(8,8,30,.7)';
		ctx.lineWidth = 2;
		ctx.strokeText(mark.glyph, x, y);
		ctx.fillStyle = '#fff';
		ctx.fillText(mark.glyph, x, y);
	}
	if (focus) {
		ctx.strokeStyle = theme.accent;
		ctx.lineWidth = focus === 2 ? 2 : 1.2;
		disc(x, y, r + 5);
		ctx.stroke();
	}
	ctx.restore();
}

function drawNatal(ctx, item, theme) {
	ctx.save();
	ctx.lineCap = 'round';
	ctx.strokeStyle = theme.rose;
	for (const [width, alpha] of [
		[item.focus ? 9 : 5, 0.2],
		[item.focus ? 3.2 : 1.8, item.below && !item.focus ? 0.6 : 1]
	]) {
		ctx.lineWidth = width;
		ctx.globalAlpha = alpha;
		ctx.beginPath();
		ctx.moveTo(item.a.x, item.a.y);
		ctx.lineTo(item.b.x, item.b.y);
		ctx.stroke();
	}
	ctx.restore();
}

function fitText(ctx, text, width) {
	if (ctx.measureText(text).width <= width) return text;
	const letters = Array.from(text);
	while (letters.length && ctx.measureText(`${letters.join('')}…`).width > width) letters.pop();
	return letters.length ? `${letters.join('')}…` : '';
}

function placeLabels(ctx, items, obstacles, showAll, w, h) {
	const rank = (m) => (m.focus ? -m.focus : m.mark.natal ? 2 : 1);
	const placed = [];
	for (const item of items.filter((m) => showAll || m.focus).sort((a, b) => rank(a) - rank(b))) {
		const font = `${item.focus ? 650 : 500} ${item.focus ? 13 : 11.5}px ${FONT}`;
		ctx.font = font;
		const text = fitText(ctx, String(item.mark.label ?? item.mark.name ?? ''), w - EDGE * 2 - 14);
		const bw = ctx.measureText(text).width + 14;
		const bh = item.focus ? 24 : 20;
		if (!text || h < bh + EDGE * 2) continue;
		// Natal labels start from either end of the dash, planet labels from the globe.
		const anchors = item.mark.natal ? [item.a, item.b] : [item];
		let best = null;
		for (const anchor of anchors) {
			for (const gap of [7, 18, 34, 54, 80]) {
				for (let turn = 0; turn < 12; turn++) {
					const dx = Math.cos(turn * 30 * RAD);
					const dy = Math.sin(turn * 30 * RAD);
					const reach = gap + (item.mark.natal ? 0 : item.r);
					const x = clamp(anchor.x + dx * (reach + bw / 2) - bw / 2, EDGE, w - EDGE - bw);
					const y = clamp(anchor.y + dy * (reach + bh / 2) - bh / 2, EDGE, h - EDGE - bh);
					const box = { x, y, w: bw, h: bh };
					if (placed.some((other) => overlaps(box, other, 3))) continue;
					const blocked = obstacles.filter((other) => overlaps(box, other, 1)).length;
					if (blocked && !item.focus) continue;
					const ax = clamp(anchor.x, x, x + bw);
					const ay = clamp(anchor.y, y, y + bh);
					const score = blocked * 1000 + Math.hypot(ax - anchor.x, ay - anchor.y) + Math.abs(dy) * 2;
					if (!best || score < best.score)
						best = { ...box, score, ax, ay, anchor, text, font, item, index: item.index };
				}
			}
		}
		if (best) placed.push(best);
	}
	return placed;
}

function drawLabels(ctx, placed, theme) {
	for (const { item, anchor, ax, ay } of placed) {
		const distance = Math.hypot(ax - anchor.x, ay - anchor.y);
		const start = item.mark.natal ? 0 : item.r + 2;
		if (distance <= start + 3) continue;
		ctx.strokeStyle = item.mark.natal ? theme.rose : theme.edge;
		ctx.lineWidth = item.focus ? 1.3 : 0.8;
		ctx.beginPath();
		ctx.moveTo(anchor.x + ((ax - anchor.x) * start) / distance, anchor.y + ((ay - anchor.y) * start) / distance);
		ctx.lineTo(ax, ay);
		ctx.stroke();
	}
	for (const { x, y, w, h, text, font, item } of placed) {
		ctx.beginPath();
		ctx.moveTo(x + 6, y);
		ctx.arcTo(x + w, y, x + w, y + h, 6);
		ctx.arcTo(x + w, y + h, x, y + h, 6);
		ctx.arcTo(x, y + h, x, y, 6);
		ctx.arcTo(x, y, x + w, y, 6);
		ctx.closePath();
		ctx.fillStyle = item.focus ? theme.focus : theme.pill;
		ctx.fill();
		if (item.focus) {
			ctx.strokeStyle = item.mark.natal ? theme.rose : theme.accent;
			ctx.lineWidth = item.focus === 2 ? 1.6 : 1;
			ctx.stroke();
		}
		ctx.font = font;
		ctx.fillStyle = item.mark.natal && !item.focus ? theme.rose : theme.text;
		ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
	}
}

export function panorama76(canvas, options = {}) {
	const {
		dark = true,
		roll = 0,
		tilt = 0,
		zoom = 1,
		hover = -1,
		selected = -1,
		labels = true,
		grid = true,
		cardinals = CARDINALS
	} = options;
	const marks = options.marks ?? [];
	const stars = options.stars ?? [];
	const belt = options.belt ?? [];
	const signs = options.signs ?? [];
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	const miss = Object.assign(() => -1, { boxes: [] });
	if (!ctx || !(w > 0) || !(h > 0)) return miss;
	const dpr = clamp(number(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(w * dpr);
	const bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	const theme = dark ? THEMES.dark : THEMES.light;
	const view = projector76(w, h, roll, tilt, zoom);
	ctx.save();
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.globalAlpha = 1;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineJoin = 'round';
	const sky = ctx.createLinearGradient(0, 0, 0, h);
	theme.sky.forEach((color, i) => sky.addColorStop(i / 2, color));
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);

	ctx.fillStyle = theme.star;
	for (const star of stars) {
		if (!valid(star)) continue;
		const p = view.project(star.az, star.alt);
		if (!p || p.x < -4 || p.y < -4 || p.x > w + 4 || p.y > h + 4) continue;
		const mag = number(star.mag, 4);
		const size = clamp(2.3 - mag * 0.34, 0.45, 2.9);
		if (mag < 1.5) {
			ctx.globalAlpha = 0.13;
			ctx.beginPath();
			ctx.arc(p.x, p.y, size * 2.8, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.globalAlpha = clamp(1.05 - mag * 0.13, 0.25, 1);
		ctx.beginPath();
		ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
	if (grid) drawGrid(ctx, view, theme);
	const frame = beltFrame(belt);
	if (frame.length) drawBelt(ctx, view, frame, theme);

	horizonPath(ctx, view, w, h, true);
	ctx.fillStyle = theme.ground;
	ctx.fill('evenodd');
	horizonPath(ctx, view, w, h, false);
	for (const [width, alpha, color] of [
		[16, 0.06, theme.horizon],
		[8, 0.13, theme.horizon],
		[3.5, 0.45, theme.horizon],
		[1.3, 1, theme.core]
	]) {
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
	}
	ctx.globalAlpha = 1;

	const base = clamp(Math.min(w, h) * 0.02, 6.5, 12) * clamp(number(zoom, 1), 0.55, 2.5) ** 0.3;
	const items = [];
	marks.forEach((mark, index) => {
		if (!valid(mark) || mark.hidden) return;
		const v = vector(mark.az, mark.alt);
		const p = view.near(v);
		if (!p) return;
		const focus = index === selected ? 2 : index === hover ? 1 : 0;
		const kind = bodyKind(mark);
		const r = base * (kind === 'sun' ? 1.3 : kind === 'moon' || kind === 'jupiter' ? 1.15 : 1) * (focus ? 1.15 : 1);
		if (p.x < -r || p.y < -r || p.x > w + r || p.y > h + r) return;
		const item = { ...p, r, mark, index, focus, below: mark.alt < 0 };
		if (mark.natal) {
			let nearest = null;
			let closest = -2;
			for (const point of frame) {
				const similarity = dot(point.v, v);
				if (similarity > closest) {
					closest = similarity;
					nearest = point;
				}
			}
			const zenith = vector(mark.az, mark.alt + 90);
			const normal = nearest ? nearest.normal : zenith;
			item.a = view.near(offset(v, normal, 9)) ?? p;
			item.b = view.near(offset(v, normal, -9)) ?? p;
			const x = Math.min(item.a.x, item.b.x) - 5;
			const y = Math.min(item.a.y, item.b.y) - 5;
			item.box = { x, y, w: Math.abs(item.a.x - item.b.x) + 10, h: Math.abs(item.a.y - item.b.y) + 10 };
		} else {
			const pad = r + 4;
			item.box = { x: p.x - pad, y: p.y - pad, w: pad * 2, h: pad * 2 };
		}
		items.push(item);
	});

	const cardinalBoxes = drawCardinals(ctx, view, cardinals, w, h, theme);
	const signBoxes = frame.length ? drawSigns(ctx, view, frame, belt, signs, items, cardinalBoxes, w, h, theme) : [];
	const byFocus = [...items].sort((a, b) => a.focus - b.focus);
	for (const item of byFocus) if (item.mark.natal) drawNatal(ctx, item, theme);
	for (const item of byFocus) if (!item.mark.natal) drawGlobe(ctx, item, theme);
	const obstacles = [...items.map((item) => item.box), ...cardinalBoxes, ...signBoxes];
	const placed = placeLabels(ctx, items, obstacles, labels, w, h);
	drawLabels(ctx, placed, theme);
	ctx.restore();

	const planets = items.filter((item) => !item.mark.natal);
	const natal = items.filter((item) => item.mark.natal);
	const distanceTo = (item, x, y) =>
		item.mark.natal ? segmentDistance(x, y, item.a, item.b) : Math.hypot(x - item.x, y - item.y);
	const closestOf = (list, x, y, reach) => {
		let found = -1;
		let least = Infinity;
		for (const item of list) {
			const distance = distanceTo(item, x, y);
			if (distance <= reach(item) && distance < least) {
				least = distance;
				found = item.index;
			}
		}
		return found;
	};
	// Drawn shapes win, then labels, then the wider 44px touch area.
	const hit = (x, y) => {
		if (!(x >= 0 && y >= 0 && x <= w && y <= h)) return -1;
		const planet = closestOf(planets, x, y, (item) => item.r + 3);
		if (planet >= 0) return planet;
		const dash = closestOf(natal, x, y, () => 4);
		if (dash >= 0) return dash;
		const label = placed.find((box) => contains(box, x, y));
		return label ? label.index : closestOf(items, x, y, () => 22);
	};
	hit.boxes = placed.map(({ x, y, w: width, h: height, index }) => ({ x, y, w: width, h: height, index }));
	return hit;
}
