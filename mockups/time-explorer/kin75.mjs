// kin75.mjs: NatalView V75 family constellation renderer (Canvas2D, no imports).
// people order: 0 YOU (centre), 1 PARENT (lower left), 2 PARTNER (right), 3 CHILD (top).

const TAU = Math.PI * 2;
const BASE = [0, 145, 0, -90]; // orbit angles in degrees, screen clockwise, 0 = right
const SAT = 0.68; // satellite radius relative to the centre wheel
const DEPTH = 0.07; // nearer wheels are slightly larger
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const PLANETS = [
	'#f5bd4f',
	'#a9bfe8',
	'#62c6b5',
	'#ee8fae',
	'#ee6a55',
	'#d9a066',
	'#b0a18a',
	'#5fc4e8',
	'#7c8cf0',
	'#b477d6'
];

const rad = (d) => (d * Math.PI) / 180;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);

function theme(dark) {
	return dark
		? {
				bg: ['#1c1d46', '#0e1029', '#060713'],
				halo: '#0b0d22',
				text: '#f6edd6',
				sub: '#b9b6d6',
				rim: ['#fff0bd', '#c9973f', '#7d5721', '#f3d58b'],
				edge: '#5b3f1a',
				tick: '#dfbd74',
				gold: '#f0cd80',
				face: ['#2b2d63', '#171939', '#0d0f26'],
				bead: '#11132e',
				soft: '#7fb4ff',
				hard: '#ff8475',
				star: '#ffffff',
				core: '#fffbea',
				shadow: '#000000'
			}
		: {
				bg: ['#fffdf6', '#f8efdc', '#eddfc3'],
				halo: '#fbf4e4',
				text: '#3a2c18',
				sub: '#76634a',
				rim: ['#e2bd68', '#a87825', '#74501a', '#cfa04a'],
				edge: '#8a6228',
				tick: '#94702f',
				gold: '#a87825',
				face: ['#fffefa', '#fbf3e1', '#f0e2c5'],
				bead: '#fffaf0',
				soft: '#3c70bd',
				hard: '#c04c3e',
				star: '#b88a3a',
				core: '#fffdf5',
				shadow: '#6b4d1e'
			};
}

function secondLine(person) {
	const parts = [];
	if (person?.letter) parts.push(String(person.letter));
	if (person?.year !== null && person?.year !== undefined && person.year !== '') {
		parts.push(String(person.year));
	}
	return parts.join(' · ');
}

// Places the four wheels for one trial centre radius, relative to the centre wheel.
function place(R, roll, m) {
	const r = R * SAT;
	const th = Math.max(2, R * 0.06 * m.c);
	const satMax = Math.max(40, r * 2);
	const satHalf = Math.min(satMax, Math.max(m.widths[1], m.widths[2], m.widths[3])) / 2;
	const ax = Math.min(m.vw / 2 - m.margin - Math.max(r * (1 + DEPTH), satHalf), 2.35 * R + 40);
	const by = Math.min((m.vh - 2 * m.margin - th - m.lab) / 2 - r * m.s, 1.3 * (R + r) * m.s + m.lab + 30);
	return BASE.map((base, index) => {
		const a = rad(base + roll);
		const depth = index ? Math.sin(a) : 0;
		const radius = index ? r * (1 + DEPTH * depth) : R;
		const x = index ? ax * Math.cos(a) : 0;
		const y = index ? by * depth : 0;
		const max = index ? satMax : Math.max(48, R * 1.5);
		const w = Math.min(max, m.widths[index]);
		const top = y + radius * m.s + th + 3;
		return {
			index,
			x,
			y,
			r: radius,
			ry: radius * m.s,
			th,
			depth,
			label: { x: x - w / 2, y: top, w, h: m.lab - 3, max }
		};
	});
}

function boxHitsDisk(b, g, gap) {
	const px = clamp(g.x, b.x, b.x + b.w);
	const py = clamp(g.y, b.y, b.y + b.h);
	return Math.hypot((px - g.x) / (g.r + gap), (py - g.y) / (g.ry + g.th + gap)) < 1;
}

function collides(groups, m) {
	for (let i = 0; i < 4; i++) {
		for (let j = i + 1; j < 4; j++) {
			const p = groups[i];
			const q = groups[j];
			const reach = p.r + q.r + m.gap + p.th / m.s;
			if (Math.hypot(p.x - q.x, (p.y - q.y) / m.s) < reach) return true;
			if (boxHitsDisk(p.label, q, m.gap) || boxHitsDisk(q.label, p, m.gap)) return true;
			const a = p.label;
			const b = q.label;
			if (
				a.x < b.x + b.w + m.gap &&
				b.x < a.x + a.w + m.gap &&
				a.y < b.y + b.h + m.gap &&
				b.y < a.y + a.h + m.gap
			)
				return true;
		}
	}
	return false;
}

// Largest centre radius that stays clear through the whole orbit, so rolling never resizes wheels.
let memo = { key: '', R: 0 };
function solve(m) {
	const key = [m.vw, m.vh, m.s, ...m.widths].join('|');
	if (memo.key === key) return memo.R;
	const clear = (R) => {
		for (let k = 0; k < 96; k++) if (collides(place(R, k * 3.75, m), m)) return false;
		return true;
	};
	let hi = Math.min(m.vw * 0.26, (m.vh * 0.5) / m.s);
	let lo = hi;
	while (lo > 10 && !clear(lo)) {
		hi = lo;
		lo *= 0.95;
	}
	for (let k = 0; k < 6 && hi > lo; k++) {
		const mid = (lo + hi) / 2;
		if (clear(mid)) lo = mid;
		else hi = mid;
	}
	memo = { key, R: lo };
	return lo;
}

function project(g, lon, k, roll, s) {
	// Aries starts at the left and signs run counterclockwise, as in a natal wheel.
	const a = Math.PI - rad(lon) + rad(roll);
	return { x: g.x + Math.cos(a) * g.r * k, y: g.y + Math.sin(a) * g.r * k * s };
}

function placeBodies(g, lons, roll, s) {
	if (!Array.isArray(lons)) return [];
	const big = g.r >= 62;
	const dot = big ? clamp(g.r * 0.085, 6, 11) : clamp(g.r * 0.06, 1.8, 4);
	const minSep = ((2.3 * dot) / (g.r * 0.8)) * (180 / Math.PI);
	const placed = [];
	lons.slice(0, 10).forEach((value, index) => {
		if (!Number.isFinite(value)) return;
		const lon = ((value % 360) + 360) % 360;
		let level = 0;
		const taken = (n) =>
			placed.some((b) => {
				const d = Math.abs(b.lon - lon);
				return b.level === n && Math.min(d, 360 - d) < minSep;
			});
		while (level < 2 && taken(level)) level++;
		placed.push({ index, lon, level, dot, big, ...project(g, lon, 0.8 - level * 0.14, roll, s) });
	});
	return placed;
}

/** Pure geometry in CSS pixels. measure(text, px, weight) returns a text width. */
export function layout75(W, H, options, measure) {
	const people = options.people ?? [];
	const tilt = rad(clamp(num(options.tilt, 40), 20, 80));
	const zoom = clamp(num(options.zoom, 1), 0.65, 1.6);
	const roll = num(options.roll, 0);
	const vw = W * zoom;
	const vh = H * zoom;
	const role = clamp(vw / 56, 9, 15);
	const sub = clamp(vw / 64, 9, 13);
	const m = {
		vw,
		vh,
		s: Math.sin(tilt),
		c: Math.cos(tilt),
		lab: 3 + role * 1.2 + sub * 1.25,
		margin: clamp(vw * 0.02, 6, 18),
		gap: clamp(vw * 0.012, 5, 11),
		widths: BASE.map((_, i) =>
			Math.max(12, measure(String(people[i]?.role ?? ''), role, 700), measure(secondLine(people[i]), sub, 500))
		)
	};
	const groups = place(solve(m), roll, m);
	const top = Math.min(...groups.map((g) => g.y - g.ry));
	const bottom = Math.max(...groups.map((g) => g.label.y + g.label.h));
	const cy = H / 2 - (top + bottom) / 2;
	for (const g of groups) {
		g.x += W / 2;
		g.y += cy;
		g.label.x += W / 2;
		g.label.y += cy;
		g.filled = Array.isArray(people[g.index]?.lons);
		g.bodies = placeBodies(g, people[g.index]?.lons, roll, m.s);
	}
	return { groups, s: m.s, c: m.c, roll, role, sub };
}

function ellipse(ctx, x, y, r, s) {
	ctx.beginPath();
	ctx.ellipse(x, y, Math.max(0, r), Math.max(0, r * s), 0, 0, TAU);
}

function line(ctx, a, b) {
	ctx.beginPath();
	ctx.moveTo(a.x, a.y);
	ctx.lineTo(b.x, b.y);
	ctx.stroke();
}

function background(ctx, W, H, t, dark) {
	const sky = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.hypot(W, H) * 0.62);
	t.bg.forEach((color, i) => sky.addColorStop(i / 2, color));
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, W, H);
	let seed = 7507;
	const random = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	ctx.fillStyle = t.star;
	const count = Math.min(240, Math.round((W * H) / 2600));
	for (let i = 0; i < count; i++) {
		const x = random() * W;
		const y = random() * H;
		const size = 0.3 + random() ** 4 * 1.3;
		ctx.globalAlpha = (dark ? 0.16 : 0.07) + random() * (dark ? 0.5 : 0.14);
		ctx.beginPath();
		ctx.arc(x, y, size, 0, TAU);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
}

function halo(ctx, x, y, r, s, color, strong) {
	ctx.strokeStyle = color;
	for (let k = 1; k <= 4; k++) {
		ctx.globalAlpha = (strong ? 0.42 : 0.24) / k;
		ctx.lineWidth = 1.6;
		ellipse(ctx, x, y, r + k * 1.4, s);
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
}

function drawEmpty(ctx, g, s, t, active) {
	ellipse(ctx, g.x, g.y, g.r, s);
	ctx.fillStyle = t.gold;
	ctx.globalAlpha = active ? 0.13 : 0.05;
	ctx.fill();
	ctx.strokeStyle = t.gold;
	ctx.lineCap = 'round';
	ctx.lineWidth = 1.5;
	ctx.globalAlpha = active ? 1 : 0.7;
	ctx.setLineDash([1, 6]);
	ctx.stroke();
	ctx.setLineDash([]);
	const badge = clamp(g.r * 0.3, 7, 24);
	ctx.beginPath();
	ctx.arc(g.x, g.y, badge, 0, TAU);
	ctx.globalAlpha = active ? 0.3 : 0.14;
	ctx.fill();
	ctx.globalAlpha = 1;
	ctx.lineWidth = clamp(g.r * 0.03, 1.4, 2.6);
	const arm = badge * 0.48;
	line(ctx, { x: g.x - arm, y: g.y }, { x: g.x + arm, y: g.y });
	line(ctx, { x: g.x, y: g.y - arm }, { x: g.x, y: g.y + arm });
}

function drawAspects(ctx, g, view, t) {
	const { s, roll } = view;
	ctx.lineWidth = clamp(g.r / 130, 0.55, 1.1);
	for (let i = 0; i < g.bodies.length; i++) {
		for (let j = i + 1; j < g.bodies.length; j++) {
			const a = g.bodies[i];
			const b = g.bodies[j];
			const d = Math.abs(a.lon - b.lon);
			const sep = Math.min(d, 360 - d);
			const aspect = [60, 90, 120, 180].find((angle) => Math.abs(sep - angle) <= 5);
			if (!aspect) continue;
			ctx.strokeStyle = aspect === 90 || aspect === 180 ? t.hard : t.soft;
			ctx.globalAlpha = 0.65 - Math.abs(sep - aspect) * 0.08;
			line(ctx, project(g, a.lon, 0.46, roll, s), project(g, b.lon, 0.46, roll, s));
		}
	}
	ctx.globalAlpha = 1;
}

function drawWheel(ctx, g, view, t, dark) {
	const { s, roll } = view;
	// Soft shadow and extruded rim give the wheel its thickness.
	ctx.fillStyle = t.shadow;
	for (let k = 3; k > 0; k--) {
		ctx.globalAlpha = dark ? 0.12 : 0.04;
		ellipse(ctx, g.x, g.y + g.th, g.r + k * 1.5, s);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
	ctx.fillStyle = t.edge;
	for (let d = g.th; d > 0; d -= 1) {
		ellipse(ctx, g.x, g.y + d, g.r, s);
		ctx.fill();
	}
	const face = ctx.createRadialGradient(g.x, g.y - g.ry * 0.3, 0, g.x, g.y, g.r);
	t.face.forEach((color, i) => face.addColorStop(i / 2, color));
	ellipse(ctx, g.x, g.y, g.r, s);
	ctx.fillStyle = face;
	ctx.fill();
	const rim = ctx.createLinearGradient(g.x - g.r, g.y - g.ry, g.x + g.r, g.y + g.ry);
	t.rim.forEach((color, i) => rim.addColorStop(i / 3, color));
	ctx.strokeStyle = rim;
	ctx.lineWidth = clamp(g.r * 0.02, 1.1, 2.6);
	ctx.stroke();
	ctx.lineWidth = 0.7;
	for (const k of [0.91, 0.46]) {
		ctx.globalAlpha = k > 0.5 ? 0.85 : 0.45;
		ellipse(ctx, g.x, g.y, g.r * k, s);
		ctx.stroke();
	}
	ctx.strokeStyle = t.tick;
	const step = g.r < 45 ? 10 : 5;
	for (let lon = 0; lon < 360; lon += step) {
		const sign = lon % 30 === 0;
		ctx.globalAlpha = sign ? 0.9 : 0.4;
		ctx.lineWidth = sign ? 1 : 0.6;
		line(ctx, project(g, lon, sign ? 0.89 : 0.94, roll, s), project(g, lon, 0.985, roll, s));
		if (sign) {
			ctx.globalAlpha = 0.13;
			line(ctx, project(g, lon, 0.46, roll, s), project(g, lon, 0.89, roll, s));
		}
	}
	drawAspects(ctx, g, view, t);
}

function drawBodies(ctx, g, view, t, options, isOn) {
	const { colors, glyphs } = options;
	for (const b of g.bodies) {
		const color = colors?.[b.index] ?? PLANETS[b.index];
		const code = 100 + 10 * g.index + b.index;
		if (isOn(code)) halo(ctx, b.x, b.y, b.dot + 1, 1, color, options.selected === code);
		ctx.strokeStyle = color;
		ctx.lineWidth = 1;
		ctx.globalAlpha = 0.6;
		line(ctx, project(g, b.lon, 0.9, view.roll, view.s), project(g, b.lon, 0.97, view.roll, view.s));
		ctx.fillStyle = color;
		ctx.globalAlpha = 0.17;
		ctx.beginPath();
		ctx.arc(b.x, b.y, b.dot * 1.55, 0, TAU);
		ctx.fill();
		ctx.globalAlpha = 1;
		ctx.beginPath();
		ctx.arc(b.x, b.y, b.dot, 0, TAU);
		const glyph = b.big ? glyphs?.[b.index] : '';
		if (glyph) {
			ctx.fillStyle = t.bead;
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = color;
			ctx.font = `600 ${(b.dot * 1.5).toFixed(1)}px "Apple Symbols", "Noto Sans Symbols 2", ${FONT}`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText(`${String(glyph).replace(/\uFE0F/g, '')}\uFE0E`, b.x, b.y + 0.5);
		} else {
			ctx.fill();
			ctx.fillStyle = t.core;
			ctx.globalAlpha = 0.8;
			ctx.beginPath();
			ctx.arc(b.x - b.dot * 0.25, b.y - b.dot * 0.25, b.dot * 0.32, 0, TAU);
			ctx.fill();
			ctx.globalAlpha = 1;
		}
	}
}

function drawLinks(ctx, view, t, options, dark) {
	const focus = [options.hover, options.selected].find((v) => Number.isInteger(v) && v >= 0);
	const touches = (person, body) => focus === person || focus === 100 + 10 * person + body;
	ctx.lineCap = 'round';
	for (const link of options.links ?? []) {
		const p = view.groups[link.a]?.bodies.find((b) => b.index === link.i);
		const q = view.groups[link.b]?.bodies.find((b) => b.index === link.j);
		if (!p || !q) continue;
		const lit = focus === undefined || touches(link.a, link.i) || touches(link.b, link.j);
		const color = link.color || t.gold;
		const dist = Math.hypot(q.x - p.x, q.y - p.y);
		const cx = (p.x + q.x) / 2;
		const cy = (p.y + q.y) / 2 - dist * (0.12 + 0.24 * view.c);
		const trace = () => {
			ctx.beginPath();
			ctx.moveTo(p.x, p.y);
			ctx.quadraticCurveTo(cx, cy, q.x, q.y);
			ctx.stroke();
		};
		ctx.strokeStyle = color;
		for (const [width, alpha] of [
			[7, 0.05],
			[3.4, 0.13],
			[1.3, 0.8]
		]) {
			ctx.lineWidth = width;
			ctx.globalAlpha = alpha * (lit ? 1 : 0.2);
			trace();
		}
		if (!lit) continue;
		if (dark) {
			ctx.strokeStyle = t.core;
			ctx.lineWidth = 0.45;
			ctx.globalAlpha = 0.7;
			trace();
		}
		// Small beads of light threaded along the arc.
		for (const u of [0.25, 0.5, 0.75]) {
			const v = 1 - u;
			const x = v * v * p.x + 2 * u * v * cx + u * u * q.x;
			const y = v * v * p.y + 2 * u * v * cy + u * u * q.y;
			ctx.fillStyle = color;
			ctx.globalAlpha = 0.2;
			ctx.beginPath();
			ctx.arc(x, y, 3.4, 0, TAU);
			ctx.fill();
			ctx.fillStyle = dark ? t.core : color;
			ctx.globalAlpha = 0.95;
			ctx.beginPath();
			ctx.arc(x, y, 1.2, 0, TAU);
			ctx.fill();
		}
	}
	ctx.globalAlpha = 1;
}

function drawText(ctx, text, x, y, px, weight, max, color, t, measure) {
	if (!text) return;
	const natural = measure(text, px, weight);
	const size = natural > max ? Math.max(8, (px * max) / natural) : px;
	let shown = text;
	if (measure(shown, size, weight) > max + 0.5) {
		const chars = Array.from(text);
		while (chars.length > 1 && measure(`${chars.join('')}…`, size, weight) > max) chars.pop();
		shown = `${chars.join('')}…`;
	}
	ctx.font = `${weight} ${size}px ${FONT}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineJoin = 'round';
	ctx.lineWidth = 3.5;
	ctx.strokeStyle = t.halo;
	ctx.globalAlpha = 0.85;
	ctx.strokeText(shown, x, y);
	ctx.globalAlpha = 1;
	ctx.fillStyle = color;
	ctx.fillText(shown, x, y);
}

export function kin75(canvas, options = {}) {
	const W = Math.max(1, canvas.clientWidth || 320);
	const H = Math.max(1, canvas.clientHeight || 320);
	const dpr = clamp(num(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(W * dpr);
	const bh = Math.round(H * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	const ctx = canvas.getContext('2d');
	const dark = Boolean(options.dark);
	const t = theme(dark);
	const people = options.people ?? [];
	const measure = (text, px, weight) => {
		ctx.font = `${weight} ${px}px ${FONT}`;
		return ctx.measureText(text).width;
	};
	const isOn = (code) => options.selected === code || options.hover === code;

	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.globalAlpha = 1;
	ctx.setLineDash([]);
	ctx.clearRect(0, 0, W, H);
	background(ctx, W, H, t, dark);

	const view = layout75(W, H, options, measure);
	const order = [...view.groups].sort((a, b) => a.y - b.y);
	for (const g of order) {
		const active = isOn(g.index);
		if (active) halo(ctx, g.x, g.y, g.r, view.s, t.gold, options.selected === g.index);
		if (g.filled) drawWheel(ctx, g, view, t, dark);
		else drawEmpty(ctx, g, view.s, t, active);
	}
	drawLinks(ctx, view, t, options, dark);
	for (const g of order) drawBodies(ctx, g, view, t, options, isOn);
	for (const g of order) {
		const { x, y, w, max } = g.label;
		const middle = x + w / 2;
		const person = people[g.index];
		drawText(
			ctx,
			String(person?.role ?? ''),
			middle,
			y + view.role * 0.6,
			view.role,
			700,
			max,
			isOn(g.index) ? t.gold : t.text,
			t,
			measure
		);
		drawText(
			ctx,
			secondLine(person),
			middle,
			y + view.role * 1.2 + view.sub * 0.62,
			view.sub,
			500,
			max,
			t.sub,
			t,
			measure
		);
	}

	return function hit(x, y) {
		if (!Number.isFinite(x) || !Number.isFinite(y)) return -1;
		let best = -1;
		let nearest = Infinity;
		for (const g of view.groups) {
			const reach = Math.max(6, Math.min(11, g.r * 0.13));
			for (const b of g.bodies) {
				const d = Math.hypot(x - b.x, y - b.y);
				if (d <= Math.max(reach, b.dot + 1) && d < nearest) {
					nearest = d;
					best = 100 + 10 * g.index + b.index;
				}
			}
		}
		if (best >= 0) return best;
		const disk = view.groups.find((g) => Math.hypot((x - g.x) / g.r, (y - g.y) / g.ry) <= 1);
		return disk ? disk.index : -1;
	};
}
