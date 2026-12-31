// rings69.mjs
const TAU = Math.PI * 2;
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const GLYPHS = '"Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", serif';
const CAMERA = 40;
const CHUNK = 2;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => {
	const t = clamp((v - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};

function rgb(hex) {
	let s = String(hex || '#ffffff').replace('#', '');
	if (s.length === 3) s = s.replace(/./g, '$&$&');
	const n = Number.parseInt(s.slice(0, 6), 16);
	return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [255, 255, 255];
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const ink = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1).toFixed(3)})`;

/** Maps local [east, north, up] to CSS pixels. `z` is depth, larger is nearer. */
export function project69({ width, height, roll = 0, tilt = 40, zoom = 1 }) {
	const r = (roll * Math.PI) / 180;
	const t = (clamp(tilt, 15, 85) * Math.PI) / 180;
	const cr = Math.cos(r),
		sr = Math.sin(r),
		ct = Math.cos(t),
		st = Math.sin(t);
	const unit = Math.min(width, height) * 0.2 * clamp(zoom, 0.1, 12);
	return ([x, y, z]) => {
		const right = x * cr - y * sr;
		const away = x * sr + y * cr;
		const depth = z * st - away * ct;
		const k = (unit * CAMERA) / Math.max(8, CAMERA - depth);
		return { x: width / 2 + right * k, y: height / 2 - (away * st + z * ct) * k, z: depth };
	};
}

function segmentDistance(x, y, a, b) {
	const dx = b.x - a.x,
		dy = b.y - a.y;
	const len = dx * dx + dy * dy;
	const t = len ? clamp(((x - a.x) * dx + (y - a.y) * dy) / len, 0, 1) : 0;
	return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
}

function background(ctx, w, h, dark) {
	const g = ctx.createRadialGradient(w / 2, h * 0.48, 0, w / 2, h / 2, Math.hypot(w, h) * 0.56);
	const stops = dark ? ['#17234a', '#0b132d', '#050a19'] : ['#fffdf5', '#f6eedc', '#e6d5b6'];
	stops.forEach((c, i) => g.addColorStop(i / 2, c));
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, w, h);
	let seed = 6907;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	const count = Math.round(clamp((w * h) / (dark ? 2100 : 6500), 16, 320));
	for (let i = 0; i < count; i++) {
		const x = random() * w,
			y = random() * h,
			m = random() ** 4;
		ctx.fillStyle = dark
			? ink(random() > 0.8 ? [255, 225, 180] : [205, 220, 255], 0.18 + m * 0.65)
			: ink([145, 106, 55], 0.08 + m * 0.18);
		ctx.beginPath();
		ctx.arc(x, y, 0.35 + m * 0.95, 0, TAU);
		ctx.fill();
	}
}

export function rings69(canvas, options = {}) {
	const {
		dark = true,
		roll = 0,
		tilt = 40,
		rings = [],
		planets = [],
		selected = -1,
		hover = -1,
		labels = true,
		zoom = 1
	} = options;
	const w = Math.max(1, canvas.clientWidth || 320);
	const h = Math.max(1, canvas.clientHeight || 320);
	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const bw = Math.round(w * dpr),
		bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	const ctx = canvas.getContext('2d');
	if (!ctx) return () => -1;

	const short = Math.min(w, h);
	const project = project69({ width: w, height: h, roll, tilt, zoom });
	const paper = dark ? [9, 16, 38] : [248, 241, 225];
	const text = dark ? [242, 244, 255] : [61, 43, 23];
	const bronze = [132, 94, 45];
	const edgeFade = (p) => smooth(-4, short * 0.12, Math.min(p.x, p.y, w - p.x, h - p.y));
	const line = (a, b) => {
		ctx.beginPath();
		ctx.moveTo(a.x, a.y);
		ctx.lineTo(b.x, b.y);
		ctx.stroke();
	};
	const disc = (x, y, r) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
	};

	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'source-over';
	ctx.shadowBlur = 0;
	ctx.lineCap = 'butt';
	ctx.lineJoin = 'round';
	ctx.setLineDash([]);
	background(ctx, w, h, dark);

	const ringFocus = selected > 0 && selected < rings.length;
	const fibers = rings.map((ring, index) => {
		const base = rgb(ring.color);
		const active = index === selected || index === hover;
		const pts = (ring.points || []).map((p) => {
			const q = project(p);
			const far = 1 - 0.55 * smooth(3, 15, Math.hypot(p[0], p[1], p[2]));
			q.fade = index === 0 ? 1 : edgeFade(q) * (active ? 1 : far);
			return q;
		});
		const color =
			index === 0 ? [255, 255, 255] : dark ? mix(base, [255, 255, 255], 0.12) : mix(base, [62, 38, 16], 0.3);
		return { index, pts, color, active, dim: ringFocus && !active && index ? 0.6 : 1 };
	});

	// The home horizon is a translucent floor beneath the linked fibers.
	const home = fibers[0];
	if (home?.pts.length) {
		ctx.beginPath();
		home.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
		ctx.closePath();
		ctx.fillStyle = dark ? 'rgba(165,190,255,.065)' : 'rgba(156,111,48,.07)';
		ctx.fill();
	}

	// Broad strokes give the fibers their light without an expensive blur per ring.
	ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
	for (const f of fibers) {
		const main = f.index === 0;
		const strength = (main ? 0.13 : f.active ? 0.16 : 0.055) * f.dim * (dark ? 1 : 0.75);
		const color = main && !dark ? [205, 157, 76] : f.color;
		for (const width of main || f.active ? [15, 7] : [7]) {
			ctx.lineWidth = width;
			for (let i = 0; i + 1 < f.pts.length; i += 4) {
				const end = Math.min(i + 4, f.pts.length - 1);
				const fade = f.pts[Math.min(i + 2, end)].fade;
				if (fade < 0.02) continue;
				ctx.strokeStyle = ink(color, strength * fade);
				ctx.beginPath();
				ctx.moveTo(f.pts[i].x, f.pts[i].y);
				for (let j = i + 1; j <= end; j++) ctx.lineTo(f.pts[j].x, f.pts[j].y);
				ctx.stroke();
			}
		}
	}
	ctx.globalCompositeOperation = 'source-over';

	const queue = [];
	const drawFiber = (f, i) => {
		const end = Math.min(i + CHUNK, f.pts.length - 1);
		const a = f.pts[i],
			b = f.pts[end],
			before = f.pts[end - 1];
		const main = f.index === 0;
		const near = smooth(-7, 7, (a.z + b.z) / 2);
		const fade = (a.fade + b.fade) / 2;
		const alpha = main ? 1 : f.active ? fade : (0.55 + near * 0.44) * fade * f.dim;
		const width = main ? 2.5 : f.active ? 2.3 : 0.95 + near * 0.65;
		const len = Math.hypot(b.x - before.x, b.y - before.y) || 1;
		ctx.beginPath();
		ctx.moveTo(a.x, a.y);
		for (let j = i + 1; j < end; j++) ctx.lineTo(f.pts[j].x, f.pts[j].y);
		// A subpixel overlap hides antialiasing seams between depth-sorted pieces.
		ctx.lineTo(b.x + ((b.x - before.x) / len) * 0.35, b.y + ((b.y - before.y) / len) * 0.35);
		ctx.lineWidth = width + (main && !dark ? 2 : 3);
		ctx.strokeStyle = main && !dark ? ink(bronze, 0.9) : ink(paper, 0.42 * fade);
		ctx.stroke();
		ctx.lineWidth = width;
		ctx.strokeStyle = ink(f.color, alpha);
		ctx.stroke();
		if (f.active && dark && !main) {
			ctx.lineWidth = 0.8;
			ctx.strokeStyle = ink([255, 255, 255], 0.65 * fade);
			ctx.stroke();
		}
		if (!main && i % 8 === 0) {
			const next = f.pts[i + 1];
			const d = Math.hypot(next.x - a.x, next.y - a.y) || 1;
			const s = f.active ? 3.5 : 2;
			const nx = (-(next.y - a.y) / d) * s,
				ny = ((next.x - a.x) / d) * s;
			ctx.lineWidth = 0.6;
			ctx.strokeStyle = ink(f.color, alpha * 0.55);
			line({ x: a.x - nx, y: a.y - ny }, { x: a.x + nx, y: a.y + ny });
		}
	};
	for (const f of fibers) {
		for (let i = 0; i + 1 < f.pts.length; i += CHUNK) {
			const a = f.pts[i],
				b = f.pts[Math.min(i + CHUNK, f.pts.length - 1)];
			if (Math.max(a.fade, b.fade) < 0.015) continue;
			queue.push({ z: (a.z + b.z) / 2, draw: () => drawFiber(f, i) });
		}
	}

	for (let degree = 0; degree < 360; degree += 5) {
		const a = (degree * Math.PI) / 180;
		const inner = degree % 90 === 0 ? 0.88 : degree % 30 === 0 ? 0.92 : 0.96;
		const p = project([Math.sin(a), Math.cos(a), 0]);
		const q = project([Math.sin(a) * inner, Math.cos(a) * inner, 0]);
		queue.push({
			z: p.z - 0.01,
			draw: () => {
				ctx.lineWidth = degree % 30 === 0 ? 1 : 0.6;
				ctx.strokeStyle = ink(dark ? [220, 230, 255] : bronze, degree % 30 === 0 ? 0.65 : 0.32);
				line(p, q);
			}
		});
	}

	const glyphRadius = clamp(short * 0.021 * Math.sqrt(clamp(zoom, 0.5, 3)), 7, 15);
	const bodies = planets.map((planet, index) => ({
		index,
		planet,
		up: planet.point[2] >= 0,
		active: selected === 100 + index || hover === 100 + index,
		p: project(planet.point),
		foot: project([planet.point[0], planet.point[1], 0]),
		color: dark ? mix(rgb(planet.color), [255, 255, 255], 0.2) : mix(rgb(planet.color), [55, 33, 13], 0.38)
	}));
	const drawPlanet = ({ planet, up, active, p, color }) => {
		const r = glyphRadius * (active ? 1.15 : 1);
		const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.2);
		glow.addColorStop(0, ink(color, (dark ? 0.42 : 0.25) * (up ? 1 : 0.6)));
		glow.addColorStop(1, ink(color, 0));
		ctx.fillStyle = glow;
		disc(p.x, p.y, r * 2.2);
		ctx.fill();
		ctx.fillStyle = ink(paper, 0.72);
		disc(p.x, p.y, r);
		ctx.fill();
		if (active) {
			ctx.lineWidth = 1.5;
			ctx.strokeStyle = ink(color, 1);
			disc(p.x, p.y, r + 2);
			ctx.stroke();
		}
		ctx.font = `${Math.round(r * 1.75)}px ${GLYPHS}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = ink(color, up || active ? 1 : 0.72);
		ctx.fillText(`${planet.glyph}\uFE0E`, p.x, p.y + 0.5);
	};
	for (const body of bodies) {
		queue.push({
			z: (body.p.z + body.foot.z) / 2,
			draw: () => {
				ctx.setLineDash(body.up ? [] : [2, 3]);
				ctx.lineWidth = body.active ? 1.5 : 0.8;
				ctx.strokeStyle = ink(body.color, body.active ? 0.95 : 0.55);
				line(body.p, body.foot);
				ctx.setLineDash([]);
				ctx.fillStyle = ink(body.color, 0.8);
				disc(body.foot.x, body.foot.y, 1.5);
				ctx.fill();
			}
		});
		queue.push({ z: body.p.z + 0.25, draw: () => drawPlanet(body) });
	}
	queue.sort((a, b) => a.z - b.z);
	for (const item of queue) item.draw();

	// Compass letters and planets also reserve space before labels are placed.
	const occupied = bodies.map(({ p }) => ({
		x: p.x - glyphRadius,
		y: p.y - glyphRadius,
		w: glyphRadius * 2,
		h: glyphRadius * 2
	}));
	const compassSize = clamp(short * 0.028, 10, 14);
	for (const [name, x, y] of [
		['N', 0, 1],
		['E', 1, 0],
		['S', 0, -1],
		['W', -1, 0]
	]) {
		const p = project([x * 1.17, y * 1.17, 0]);
		ctx.font = `600 ${compassSize}px ${FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.lineWidth = 3;
		ctx.strokeStyle = ink(paper, 0.85);
		ctx.strokeText(name, p.x, p.y);
		ctx.fillStyle = name === 'N' ? (dark ? '#ffd68a' : '#93511b') : ink(text, 0.82);
		ctx.fillText(name, p.x, p.y);
		occupied.push({ x: p.x - 8, y: p.y - 8, w: 16, h: 16 });
	}

	const boxes = [];
	const fit = (value, max) => {
		let s = String(value ?? '');
		if (ctx.measureText(s).width <= max) return s;
		while (s.length > 1 && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1);
		return `${s.trimEnd()}…`;
	};
	const overlap = (a, b) =>
		Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + 4) *
		Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + 4);

	const addLabel = (index, forced) => {
		const f = fibers[index];
		if (!f?.pts.length || boxes.some((b) => b.index === index)) return;
		const max = Math.min(180, w * 0.44);
		const nameFont = `600 11px ${FONT}`,
			stateFont = `10px ${FONT}`;
		ctx.font = nameFont;
		const name = fit(rings[index].name, max);
		const nameWidth = ctx.measureText(name).width;
		ctx.font = stateFont;
		const state = fit(rings[index].state, max);
		const width = Math.max(nameWidth, ctx.measureText(state).width) + 14;
		const height = state ? 32 : 20;
		const ideal = short * 0.3;
		const gap = (p) => Math.abs(Math.hypot(p.x - w / 2, p.y - h / 2) - ideal);
		let anchors = f.pts.filter(
			(p, i) => i % 6 === 0 && p.x > 8 && p.y > 8 && p.x < w - 8 && p.y < h - 8 && p.fade > 0.25
		);
		if (!anchors.length) {
			if (!forced) return;
			const nearest = f.pts.reduce((a, b) => (gap(a) < gap(b) ? a : b));
			anchors = [{ x: clamp(nearest.x, 8, w - 8), y: clamp(nearest.y, 8, h - 8) }];
		}
		anchors.sort((a, b) => gap(a) - gap(b));
		let best = null;
		search: for (const p of anchors) {
			const angle = Math.atan2(p.y - h / 2, p.x - w / 2);
			for (const distance of [14, 28, 46]) {
				for (const turn of [0, 0.6, -0.6, 1.25, -1.25]) {
					const dx = Math.cos(angle + turn),
						dy = Math.sin(angle + turn);
					const rawX = p.x + dx * (distance + width / 2) - width / 2;
					const rawY = p.y + dy * (distance + height / 2) - height / 2;
					const x = clamp(rawX, 5, Math.max(5, w - width - 5));
					const y = clamp(rawY, 5, Math.max(5, h - height - 5));
					const box = { index, x, y, w: width, h: height, p, name, state, nameFont, stateFont };
					const cost = [...occupied, ...boxes].reduce((sum, other) => sum + overlap(box, other), 0);
					const total = cost + Math.hypot(rawX - x, rawY - y);
					if (!best || total < best.total) best = { box, cost, total };
					if (total === 0) break search;
				}
			}
		}
		if (best && (forced || best.cost === 0)) boxes.push(best.box);
	};

	if (selected >= 0 && selected < rings.length) addLabel(selected, true);
	if (labels) {
		if (hover >= 0 && hover < rings.length) addLabel(hover, false);
		addLabel(0, false);
		const limit = clamp(Math.round((w * h) / 42000) + 1, 2, 10);
		const stride = Math.max(1, Math.floor((rings.length - 1) / limit));
		for (let i = 1; i < rings.length && boxes.length < limit; i += stride) addLabel(i, false);
	}
	for (const box of boxes) {
		const f = fibers[box.index];
		const color = box.index === 0 && !dark ? bronze : f.color;
		const end = { x: clamp(box.p.x, box.x, box.x + box.w), y: clamp(box.p.y, box.y, box.y + box.h) };
		ctx.lineWidth = 0.8;
		ctx.strokeStyle = ink(color, 0.8);
		line(box.p, end);
		ctx.fillStyle = ink(color, 1);
		disc(box.p.x, box.p.y, 2);
		ctx.fill();
		ctx.fillStyle = ink(paper, 0.88);
		ctx.fillRect(box.x, box.y, box.w, box.h);
		ctx.fillStyle = ink(color, 0.9);
		ctx.fillRect(box.x, box.y, 2, box.h);
		ctx.textAlign = 'left';
		ctx.textBaseline = 'middle';
		ctx.font = box.nameFont;
		ctx.fillStyle = ink(text, 1);
		ctx.fillText(box.name, box.x + 8, box.y + 10);
		if (box.state) {
			ctx.font = box.stateFont;
			ctx.fillStyle = ink(text, 0.78);
			ctx.fillText(box.state, box.x + 8, box.y + 23);
		}
	}

	return (x, y) => {
		if (!(x >= 0 && y >= 0 && x <= w && y <= h)) return -1;
		const label = boxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
		if (label) return label.index;
		let found = -1,
			best = glyphRadius + 6;
		for (const body of bodies) {
			const d = Math.hypot(x - body.p.x, y - body.p.y);
			if (d < best) [best, found] = [d, 100 + body.index];
		}
		if (found >= 0) return found;
		best = Infinity;
		for (const f of fibers) {
			for (let i = 1; i < f.pts.length; i++) {
				const a = f.pts[i - 1],
					b = f.pts[i];
				if (Math.max(a.fade, b.fade) < 0.1) continue;
				const d = segmentDistance(x, y, a, b);
				if (d > 9) continue;
				// Nearby crossings favor the front strand, with a small preference for home.
				const score = d - clamp((a.z + b.z) / 2, -10, 10) * 0.08 - (f.index === 0 ? 1.5 : 0);
				if (score < best) [best, found] = [score, f.index];
			}
		}
		return found;
	};
}
