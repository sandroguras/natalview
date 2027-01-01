// ice56.mjs
const RAD = Math.PI / 180;
const MID = 1950; // depth of the track centre, metres
const REACH = 740; // half length of the track
const ICE = 690; // radius of the drawn ice column
const DETAIL_TOP = 1420;
const FLOOR = 2490;
const CONE = Math.tan(49 * RAD); // wavefront opening for a 41 degree Cherenkov angle
const TAU = Math.PI * 2;
const layers = new WeakMap();

const DARK = {
	sky: ['#101d3b', '#0a142b', '#050a18'],
	ice: '92,150,220',
	iceAlpha: [0.05, 0.1, 0.2],
	streak: '165,210,255',
	bead: '150,200,245',
	rim: '244,211,138',
	ink: '224,205,160',
	snow: '205,228,250',
	cone: '80,160,255',
	walls: ['#d9e4f2', '#8fa4c0', '#5d7394'],
	stops: [
		[0, 70, 225, 255],
		[0.4, 150, 110, 255],
		[0.72, 255, 105, 190],
		[1, 255, 200, 80]
	]
};
const LIGHT = {
	sky: ['#fdf9ef', '#f6eddb', '#eadcc1'],
	ice: '105,145,175',
	iceAlpha: [0.07, 0.13, 0.22],
	streak: '110,125,135',
	bead: '112,88,56',
	rim: '160,108,42',
	ink: '105,76,38',
	snow: '255,255,255',
	cone: '40,110,205',
	walls: ['#fffdf8', '#c5a77c', '#987748'],
	stops: [
		[0, 0, 135, 170],
		[0.4, 105, 65, 205],
		[0.72, 205, 45, 125],
		[1, 190, 120, 10]
	]
};

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const finite = (n, fallback) => (Number.isFinite(n) ? n : fallback);
const rgba = (rgb, a) => `rgba(${rgb},${clamp(a, 0, 1).toFixed(3)})`;
// Deterministic 0..1 noise, so the ice never flickers between frames.
const noise = (n) => {
	const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
	return v - Math.floor(v);
};

function ramp(stops) {
	return Array.from({ length: 65 }, (_, i) => {
		const t = i / 64;
		let k = 1;
		while (k < stops.length - 1 && t > stops[k][0]) k++;
		const a = stops[k - 1];
		const b = stops[k];
		const f = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
		return [1, 2, 3].map((c) => Math.round(a[c] + (b[c] - a[c]) * f)).join(',');
	});
}
DARK.ramp = ramp(DARK.stops);
LIGHT.ramp = ramp(LIGHT.stops);

/** Shared projection. project(east, north, depth) => [cssX, cssY, nearness]. */
export function iceView56(w, h, { roll = 0, tilt = 18, overview = false } = {}) {
	const r = finite(roll, 0) * RAD;
	const t = clamp(finite(tilt, 18), 15, 80) * RAD;
	const cr = Math.cos(r);
	const sr = Math.sin(r);
	const ct = Math.cos(t);
	const st = Math.sin(t);
	const small = w < 360;
	const left = small ? 30 : 46;
	const right = small ? 10 : 22;
	const top = small ? 10 : 18;
	const bottom = small ? 24 : 32;
	let hi;
	let lo;
	if (overview) {
		hi = ICE * st + 70;
		lo = -Math.max(FLOOR * ct + ICE * st, MID * ct + REACH);
	} else {
		const half = Math.max(REACH + 15, (MID - DETAIL_TOP) * ct + ICE * st, (FLOOR - MID) * ct + ICE * st);
		hi = -MID * ct + half;
		lo = -MID * ct - half;
	}
	const s = Math.max(0.001, Math.min((w - left - right) / (2 * (REACH + 20)), (h - top - bottom) / (hi - lo)));
	const cx = left + (w - left - right) / 2;
	const oy = top + (h - top - bottom) / 2 + ((hi + lo) / 2) * s;
	const project = (x, y, depth) => {
		const away = x * sr + y * cr;
		return [cx + (x * cr - y * sr) * s, oy - (away * st - depth * ct) * s, ((MID - depth) * st - away * ct) / 800];
	};
	return { s, cx, oy, ct, st, cr, sr, overview: Boolean(overview), project };
}

function line(ctx, a, b) {
	ctx.beginPath();
	ctx.moveTo(a[0], a[1]);
	ctx.lineTo(b[0], b[1]);
	ctx.stroke();
}

function dot(ctx, x, y, r) {
	ctx.beginPath();
	ctx.arc(x, y, r, 0, TAU);
	ctx.fill();
}

function polygon(ctx, points) {
	ctx.beginPath();
	points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
	ctx.closePath();
}

function hull(points) {
	const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const half = (list) => {
		const out = [];
		for (const p of list) {
			while (out.length > 1) {
				const a = out[out.length - 2];
				const b = out[out.length - 1];
				if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
				out.pop();
			}
			out.push(p);
		}
		out.pop();
		return out;
	};
	return [...half(sorted), ...half(sorted.reverse())];
}

function drawIce(ctx, w, h, view, c) {
	const sky = ctx.createLinearGradient(0, 0, 0, h);
	c.sky.forEach((color, i) => sky.addColorStop(i / 2, color));
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);

	const { cx, s, st, project, overview } = view;
	const topDepth = overview ? 0 : DETAIL_TOP;
	const yTop = project(0, 0, topDepth)[1];
	const yFloor = project(0, 0, FLOOR)[1];
	const rx = ICE * s;
	const ry = rx * st;

	// Open ice column: silhouette, floor, then streaks on the far wall.
	const body = ctx.createLinearGradient(0, yTop - ry, 0, yFloor + ry);
	c.iceAlpha.forEach((a, i) => body.addColorStop(i / 2, rgba(c.ice, a)));
	ctx.fillStyle = body;
	ctx.beginPath();
	ctx.ellipse(cx, yTop, rx, ry, 0, Math.PI, TAU);
	ctx.lineTo(cx + rx, yFloor);
	ctx.ellipse(cx, yFloor, rx, ry, 0, 0, Math.PI);
	ctx.closePath();
	ctx.fill();

	const floor = ctx.createRadialGradient(cx, yFloor, 0, cx, yFloor, rx);
	floor.addColorStop(0, rgba(c.ice, 0.26));
	floor.addColorStop(1, rgba(c.ice, 0.06));
	ctx.fillStyle = floor;
	ctx.beginPath();
	ctx.ellipse(cx, yFloor, rx, ry, 0, 0, TAU);
	ctx.fill();

	ctx.lineWidth = 0.7;
	for (const far of [true, false]) {
		ctx.strokeStyle = rgba(c.streak, far ? 0.13 : 0.045);
		ctx.beginPath();
		for (let i = 0; i < 84; i++) {
			const a = ((i + noise(i)) / 84) * TAU;
			const x = Math.cos(a) * ICE;
			const y = Math.sin(a) * ICE;
			if (x * view.sr + y * view.cr > 0 !== far) continue;
			const span = FLOOR - topDepth;
			const from = topDepth + span * noise(i + 100) * 0.55;
			const to = from + (FLOOR - from) * (0.35 + 0.65 * noise(i + 200));
			const p = project(x, y, from);
			const q = project(x, y, to);
			ctx.moveTo(p[0], p[1]);
			ctx.lineTo(q[0], q[1]);
		}
		ctx.stroke();
	}

	ctx.strokeStyle = rgba(c.ice, 0.4);
	ctx.lineWidth = 0.8;
	line(ctx, [cx - rx, yTop], [cx - rx, yFloor]);
	line(ctx, [cx + rx, yTop], [cx + rx, yFloor]);
	ctx.strokeStyle = rgba(c.ice, 0.35);
	ctx.beginPath();
	ctx.ellipse(cx, yTop, rx, ry, 0, 0, TAU);
	ctx.stroke();

	const glint = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
	glint.addColorStop(0, rgba(c.rim, 0.35));
	glint.addColorStop(0.32, rgba(c.rim, 1));
	glint.addColorStop(0.7, rgba(c.rim, 0.55));
	glint.addColorStop(1, rgba(c.rim, 0.3));
	for (const [width, alpha] of [
		[5, 0.12],
		[1.1, 0.95]
	]) {
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = glint;
		ctx.lineWidth = width;
		ctx.beginPath();
		ctx.ellipse(cx, yFloor, rx, ry, 0, 0, TAU);
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
}

function drawLattice(ctx, view, c, strings, dark) {
	// Four depth groups keep thousands of beads down to a handful of fills.
	const groups = [[], [], [], []];
	for (const string of strings) {
		if (!string.depths.length) continue;
		const near = view.project(string.x, string.y, MID)[2];
		groups[clamp(Math.floor((near + 0.85) / 0.425), 0, 3)].push(string);
	}
	const size = clamp(view.s * 4.4, 0.75, 2.1);
	groups.forEach((group, g) => {
		if (!group.length) return;
		const light = 0.45 + g * 0.18;
		ctx.lineWidth = 0.55;
		if (view.overview) {
			ctx.strokeStyle = rgba(c.bead, 0.11 * light);
			ctx.beginPath();
			for (const { x, y, depths } of group) {
				const a = view.project(x, y, 0);
				const b = view.project(x, y, depths[0]);
				ctx.moveTo(a[0], a[1]);
				ctx.lineTo(b[0], b[1]);
			}
			ctx.stroke();
		}
		ctx.strokeStyle = rgba(c.bead, 0.24 * light);
		ctx.beginPath();
		for (const { x, y, depths } of group) {
			const a = view.project(x, y, depths[0]);
			const b = view.project(x, y, depths[depths.length - 1]);
			ctx.moveTo(a[0], a[1]);
			ctx.lineTo(b[0], b[1]);
		}
		ctx.stroke();
		const passes = dark
			? [
					[size * 2.6, 0.09],
					[size, 0.6]
				]
			: [[size, 0.58]];
		for (const [d, alpha] of passes) {
			ctx.fillStyle = rgba(c.bead, alpha * light);
			ctx.beginPath();
			for (const { x, y, depths } of group) {
				for (const depth of depths) {
					const p = view.project(x, y, depth);
					ctx.rect(p[0] - d / 2, p[1] - d / 2, d, d);
				}
			}
			ctx.fill();
		}
	});
}

function drawStation(ctx, view, c) {
	const k = Math.max(1, 24 / (130 * view.s));
	const at = (x, y, z) => view.project(x * k, y * k, -z * k);
	const away = (x, y) => x * view.sr + y * view.cr;
	const tower = (x) => {
		const base = at(x, 0, 0);
		const top = at(x, 0, 78);
		const r = 17 * k * view.s;
		ctx.fillStyle = c.walls[1];
		ctx.beginPath();
		ctx.ellipse(base[0], base[1], r, r * view.st, 0, 0, Math.PI);
		ctx.lineTo(top[0] - r, top[1]);
		ctx.lineTo(top[0] + r, top[1]);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = c.walls[0];
		ctx.beginPath();
		ctx.ellipse(top[0], top[1], r, r * view.st, 0, 0, TAU);
		ctx.fill();
	};
	const order = [-78, 78].sort((a, b) => away(b, 0) - away(a, 0));
	tower(order[0]);
	const corners = [
		[-60, -32],
		[60, -32],
		[60, 32],
		[-60, 32]
	];
	const normals = [
		[0, -1],
		[1, 0],
		[0, 1],
		[-1, 0]
	];
	normals.forEach((n, i) => {
		if (away(n[0], n[1]) >= 0) return;
		const a = corners[i];
		const b = corners[(i + 1) % 4];
		ctx.fillStyle = c.walls[i % 2 ? 2 : 1];
		polygon(ctx, [at(a[0], a[1], 0), at(b[0], b[1], 0), at(b[0], b[1], 50), at(a[0], a[1], 50)]);
		ctx.fill();
		ctx.strokeStyle = rgba(c.rim, 0.95);
		ctx.lineWidth = 1;
		const mix = (f) => at(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 28);
		line(ctx, mix(0.2), mix(0.8));
	});
	ctx.fillStyle = c.walls[0];
	polygon(
		ctx,
		corners.map(([x, y]) => at(x, y, 50))
	);
	ctx.fill();
	tower(order[1]);
}

function drawSurface(ctx, view, c) {
	const { cx, s, st, project } = view;
	const y0 = project(0, 0, 0)[1];
	ctx.fillStyle = rgba(c.snow, 0.17);
	ctx.beginPath();
	ctx.ellipse(cx, y0, ICE * s, ICE * s * st, 0, 0, TAU);
	ctx.fill();
	ctx.strokeStyle = rgba(c.ink, 0.22);
	ctx.lineWidth = 0.6;
	ctx.beginPath();
	for (let g = -600; g <= 600; g += 150) {
		const chord = Math.sqrt(ICE * ICE - g * g);
		for (const [a, b] of [
			[project(g, -chord, 0), project(g, chord, 0)],
			[project(-chord, g, 0), project(chord, g, 0)]
		]) {
			ctx.moveTo(a[0], a[1]);
			ctx.lineTo(b[0], b[1]);
		}
	}
	ctx.stroke();
	ctx.strokeStyle = rgba(c.rim, 0.75);
	ctx.lineWidth = 0.9;
	ctx.beginPath();
	ctx.ellipse(cx, y0, ICE * s, ICE * s * st, 0, 0, TAU);
	ctx.stroke();
	drawStation(ctx, view, c);
}

function drawScale(ctx, w, h, view, c) {
	const small = w < 360;
	const x = view.cx - ICE * view.s;
	const ticks = view.overview ? [0, 500, 1000, 1500, 2000, 2450] : [1450, 1700, 1950, 2200, 2450];
	ctx.font = `${small ? 9 : 10.5}px system-ui, sans-serif`;
	ctx.textAlign = 'right';
	ctx.textBaseline = 'middle';
	ctx.lineWidth = 1;
	let last = -Infinity;
	for (const depth of ticks) {
		const y = view.project(0, 0, depth)[1];
		ctx.strokeStyle = rgba(c.ink, 0.65);
		line(ctx, [x - 5, y], [x + 1, y]);
		if (y - last < 12) continue;
		ctx.fillStyle = rgba(c.ink, 0.9);
		ctx.fillText(small ? String(depth) : `${depth} m`, x - 8, y);
		last = y;
	}
	const metres = view.overview ? 500 : 200;
	const length = metres * view.s;
	const end = w - 12;
	const y = h - 9;
	ctx.strokeStyle = rgba(c.ink, 0.8);
	line(ctx, [end - length, y], [end, y]);
	line(ctx, [end - length, y - 3], [end - length, y + 3]);
	line(ctx, [end, y - 3], [end, y + 3]);
	ctx.fillStyle = rgba(c.ink, 0.9);
	ctx.fillText(`${metres} m`, end - length - 6, y);
}

function drawStatic(ctx, w, h, view, c, strings, dark) {
	drawIce(ctx, w, h, view, c);
	drawLattice(ctx, view, c, strings, dark);
	if (view.overview) drawSurface(ctx, view, c);
	drawScale(ctx, w, h, view, c);
}

function unit(v) {
	const [x, y, z] = [0, 1, 2].map((i) => finite(v?.[i], 0));
	const n = Math.hypot(x, y, z);
	return n > 1e-6 ? [x / n, y / n, z / n] : [0, 0, 1];
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function drawCone(ctx, view, c, src, phase, dark) {
	const length = Math.min(340, 2 * REACH * phase);
	if (length < 4) return;
	const along = REACH * (1 - 2 * phase);
	const u = unit(cross(src, Math.abs(src[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
	const v = cross(src, u);
	const ring = (f) =>
		Array.from({ length: 40 }, (_, i) => {
			const a = (i / 40) * TAU;
			const r = length * f * CONE;
			const p = [0, 1, 2].map(
				(k) => src[k] * (along + length * f) + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) * r
			);
			return view.project(p[0], p[1], MID - p[2]);
		});
	const head = view.project(src[0] * along, src[1] * along, MID - src[2] * along);
	const rim = ring(1);
	const radius = Math.max(1, ...rim.map((p) => Math.hypot(p[0] - head[0], p[1] - head[1])));
	const fade = 1 - 0.6 * clamp((phase - 0.9) / 0.1, 0, 1);
	const fill = ctx.createRadialGradient(head[0], head[1], 0, head[0], head[1], radius);
	fill.addColorStop(0, rgba(c.cone, (dark ? 0.36 : 0.26) * fade));
	fill.addColorStop(0.55, rgba(c.cone, 0.13 * fade));
	fill.addColorStop(1, rgba(c.cone, 0.02));
	ctx.fillStyle = fill;
	polygon(ctx, hull([head, ...rim]));
	ctx.fill();
	ctx.lineWidth = 0.8;
	for (const f of [0.25, 0.5, 0.75, 1]) {
		ctx.strokeStyle = rgba(c.cone, (0.42 - 0.3 * f) * fade);
		polygon(ctx, f === 1 ? rim : ring(f));
		ctx.stroke();
	}
}

function drawTrack(ctx, view, c, src, phase, dark) {
	const at = (m) => view.project(src[0] * m, src[1] * m, MID - src[2] * m);
	const start = at(REACH);
	const end = at(-REACH);
	const head = at(REACH * (1 - 2 * phase));

	// Footprint on the floor makes the direction readable in three dimensions.
	ctx.strokeStyle = rgba(c.rim, 0.2);
	ctx.lineWidth = 1;
	const m = ICE * 0.98;
	line(ctx, view.project(src[0] * m, src[1] * m, FLOOR), view.project(-src[0] * m, -src[1] * m, FLOOR));

	ctx.lineCap = 'round';
	const whole = dark
		? [
				['140,195,255', 7, 0.07],
				['255,255,255', 1.2, 0.5]
			]
		: [
				[c.rim, 4.4, 0.32],
				['255,255,255', 2, 0.95]
			];
	const passed = dark
		? [
				['110,175,255', 13, 0.08],
				['160,210,255', 6, 0.2],
				['255,255,255', 2.1, 1]
			]
		: [
				[c.rim, 11, 0.12],
				[c.rim, 5.4, 0.6],
				['255,255,255', 2.8, 1]
			];
	for (const [color, width, alpha] of whole) {
		ctx.strokeStyle = rgba(color, alpha);
		ctx.lineWidth = width;
		line(ctx, start, end);
	}
	if (phase > 0) {
		for (const [color, width, alpha] of passed) {
			ctx.strokeStyle = rgba(color, alpha);
			ctx.lineWidth = width;
			line(ctx, start, head);
		}
	}
	ctx.lineCap = 'butt';
	return head;
}

function drawHead(ctx, head, c, dark, size) {
	const r = size * 5;
	const glow = ctx.createRadialGradient(head[0], head[1], 0, head[0], head[1], r);
	const color = dark ? '170,215,255' : c.rim;
	glow.addColorStop(0, rgba(color, 0.85));
	glow.addColorStop(0.3, rgba(color, 0.3));
	glow.addColorStop(1, rgba(color, 0));
	ctx.fillStyle = glow;
	dot(ctx, head[0], head[1], r);
	if (!dark) {
		ctx.fillStyle = rgba(c.rim, 1);
		dot(ctx, head[0], head[1], size * 1.35);
	}
	ctx.fillStyle = '#ffffff';
	dot(ctx, head[0], head[1], size);
}

function drawHits(ctx, view, c, hits, lit, phase, base, dark) {
	const color = (t) => c.ramp[Math.round(clamp(t, 0, 1) * 64)];
	const drawn = lit.map((p) => {
		const flash = Math.exp(-(phase - hits[p.i].t) * 18);
		return { ...p, flash, r: base * (1 + clamp(p.near, -1, 1) * 0.16 + flash * 0.55) };
	});
	// Halos first, so no glow washes over a neighbouring bead.
	ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
	for (const p of drawn) {
		const rgb = color(hits[p.i].t);
		ctx.fillStyle = rgba(rgb, (dark ? 0.09 : 0.07) + p.flash * 0.1);
		dot(ctx, p.x, p.y, p.r * 3.3);
		ctx.fillStyle = rgba(rgb, (dark ? 0.24 : 0.17) + p.flash * 0.15);
		dot(ctx, p.x, p.y, p.r * 1.85);
	}
	ctx.globalCompositeOperation = 'source-over';
	for (const p of drawn) {
		ctx.fillStyle = rgba(color(hits[p.i].t), 1);
		dot(ctx, p.x, p.y, p.r);
		ctx.fillStyle = rgba('255,255,255', 0.6 + p.flash * 0.4);
		dot(ctx, p.x - p.r * 0.22, p.y - p.r * 0.25, p.r * 0.38);
	}
}

function drawFocus(ctx, view, c, hit, phase, base, strong) {
	const [x, y] = view.project(hit.x, hit.y, hit.depth);
	const rgb = c.ramp[Math.round(clamp(hit.t, 0, 1) * 64)];
	ctx.strokeStyle = rgba(rgb, strong ? 0.6 : 0.35);
	ctx.lineWidth = strong ? 1.3 : 1;
	line(ctx, view.project(hit.x, hit.y, 1450), view.project(hit.x, hit.y, 2450));
	if (hit.t <= phase) {
		ctx.fillStyle = rgba(rgb, 1);
		dot(ctx, x, y, base * 1.5);
		ctx.fillStyle = '#ffffff';
		dot(ctx, x, y, base * 0.65);
	}
	ctx.strokeStyle = rgba(c.rim, strong ? 1 : 0.8);
	ctx.lineWidth = strong ? 1.8 : 1.2;
	ctx.beginPath();
	ctx.arc(x, y, base * (strong ? 2.7 : 2.2), 0, TAU);
	ctx.stroke();
}

export function ice56(canvas, options = {}) {
	const {
		roll = 0,
		tilt = 18,
		dark = true,
		strings = [],
		hits = [],
		source,
		selected = -1,
		hover = -1,
		overview = false
	} = options;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w > 0) || !(h > 0)) return () => -1;

	const phase = clamp(finite(options.phase, 0), 0, 1);
	const dpr = clamp(finite(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(w * dpr);
	const bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	const c = dark ? DARK : LIGHT;
	const view = iceView56(w, h, { roll, tilt, overview });

	// The ice and lattice only change with the view, so playback reuses one layer.
	// Pass a new strings array if the detector geometry changes.
	let cache = layers.get(canvas);
	if (!cache) {
		const layer = canvas.ownerDocument?.createElement?.('canvas');
		const layerCtx = layer?.getContext('2d');
		if (layerCtx) {
			cache = { layer, ctx: layerCtx, key: '', strings: null };
			layers.set(canvas, cache);
		}
	}
	if (cache) {
		const key = [w, h, dpr, roll, tilt, Boolean(dark), Boolean(overview)].join('|');
		if (cache.key !== key || cache.strings !== strings) {
			if (cache.layer.width !== bw) cache.layer.width = bw;
			if (cache.layer.height !== bh) cache.layer.height = bh;
			cache.ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
			drawStatic(cache.ctx, w, h, view, c, strings, dark);
			cache.key = key;
			cache.strings = strings;
		}
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.drawImage(cache.layer, 0, 0);
		ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	} else {
		ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
		drawStatic(ctx, w, h, view, c, strings, dark);
	}

	const lit = [];
	hits.forEach((hit, i) => {
		if (!(hit.t <= phase)) return;
		const [x, y, near] = view.project(hit.x, hit.y, hit.depth);
		lit.push({ i, x, y, near });
	});
	lit.sort((a, b) => a.near - b.near || a.i - b.i);

	const base = clamp(w / 190, 2.2, 4.2) * (overview ? 0.72 : 1);
	const src = unit(source);
	drawCone(ctx, view, c, src, phase, dark);
	const head = drawTrack(ctx, view, c, src, phase, dark);
	drawHits(ctx, view, c, hits, lit, phase, base, dark);
	drawHead(ctx, head, c, dark, base);
	if (hits[hover] && hover !== selected) drawFocus(ctx, view, c, hits[hover], phase, base, false);
	if (hits[selected]) drawFocus(ctx, view, c, hits[selected], phase, base, true);

	const reach = Math.max(14, base * 3);
	return function hit(x, y) {
		let best = -1;
		let distance = reach;
		// Lit hits run far to near, so an exact tie goes to the front bead.
		for (const p of lit) {
			const d = Math.hypot(p.x - x, p.y - y);
			if (d <= distance) {
				distance = d;
				best = p.i;
			}
		}
		return best;
	};
}
