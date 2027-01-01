// twin66.mjs
// NatalView V66 The Great Year: tilted zodiac disk comparing two charts.
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const TEXT = '\uFE0E';
const SIGNS = [...'♈♉♊♋♌♍♎♏♐♑♒♓'];
const GLYPHS = [...'☉☽☿♀♂♃♄'];
const FONT = '"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols",serif';
const DARK_COLORS = ['#ffd25e', '#cfe0ff', '#5fe3d0', '#ff9cc4', '#ff6a4d', '#ffab5c', '#b9a2ff'];
const LIGHT_COLORS = ['#b57900', '#4d6690', '#0d8074', '#b83a72', '#bd3520', '#ad5c12', '#6a4cb8'];
const ELEMENTS = ['#ff7a4d', '#7fbf6a', '#ffd76a', '#5aa9ff'];
const SIZES = [1.16, 1, 0.84, 0.98, 0.9, 1.16, 0.84];
const BASE = [
	['#fff6c9', '#ffc13b', '#e8720c'],
	['#f7f8fb', '#b9c0cc', '#69707f'],
	['#e6d3bd', '#a48d78', '#54463d'],
	['#fff3d3', '#e8bd7c', '#96602f'],
	['#ffb58a', '#cf5a34', '#6b2115'],
	['#fff0d6', '#d9a875', '#7c4a2c'],
	['#fff2c8', '#d8b878', '#7d5f34'],
	['#a9e4ff', '#2b7fd0', '#0a2459']
];

function random(seed) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const rnd = random(66);
const spread = () => rnd() + rnd() + rnd() - 1.5;
const STARS = Array.from({ length: 230 }, () => [rnd(), rnd(), 0.35 + rnd() ** 4 * 1.5, 0.2 + rnd() * 0.7]);
const DUST = Array.from({ length: 1100 }, (_, i) => {
	const r = 0.09 + 0.55 * rnd() ** 0.8;
	return {
		r,
		a: (i % 2) * Math.PI - r * 8 + spread() * 0.75,
		z: spread() * 0.055 * (1 - r),
		s: 0.6 + rnd() ** 3 * 1.8,
		tone: i % 3
	};
});
const SPOTS = BASE.map(() =>
	Array.from({ length: 13 }, () => {
		const a = rnd() * TAU;
		const d = Math.sqrt(rnd()) * 0.88;
		return [Math.cos(a) * d, Math.sin(a) * d, 0.07 + rnd() * 0.15, rnd() * Math.PI];
	})
);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const finite = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);
const shortest = (from, to) => ((((to - from + 180) % 360) + 360) % 360) - 180;

function rgba(hex, alpha) {
	const n = parseInt(hex.slice(1), 16);
	return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Continuous lanes: close longitudes stack inward without jumping as they move. */
function lanes(longitudes) {
	const out = [];
	longitudes.forEach((lon, i) => {
		let lane = 0;
		for (let j = 0; j < i; j++) {
			const t = clamp((14 - Math.abs(shortest(longitudes[j], lon))) / 6, 0, 1);
			lane = Math.max(lane, (out[j] + 1) * t * t * (3 - 2 * t));
		}
		out.push(lane);
	});
	return out;
}

/** Resolve the remaining screen overlaps, also keeping bodies clear of Earth. */
function separate(points, cx, cy, gap, core, limit) {
	for (let pass = 0; pass < 80; pass++) {
		let moved = false;
		for (let i = 0; i < points.length; i++) {
			const p = points[i];
			const ex = p.x - cx;
			const ey = p.y - cy;
			const e = Math.hypot(ex, ey);
			if (e < core || e > limit) {
				const target = e < core ? core : limit;
				const a = e < 1e-6 ? i * 2.4 : Math.atan2(ey, ex);
				p.x = cx + Math.cos(a) * target;
				p.y = cy + Math.sin(a) * target;
			}
			for (let j = 0; j < i; j++) {
				const q = points[j];
				const d = Math.hypot(p.x - q.x, p.y - q.y);
				if (d >= gap - 0.02) continue;
				const a = d < 1e-6 ? i * 2.4 + j : Math.atan2(p.y - q.y, p.x - q.x);
				const push = (gap - d) / 2;
				p.x += Math.cos(a) * push;
				p.y += Math.sin(a) * push;
				q.x -= Math.cos(a) * push;
				q.y -= Math.sin(a) * push;
				moved = true;
			}
		}
		if (!moved) break;
	}
}

function disc(ctx, x, y, r, fill) {
	ctx.beginPath();
	ctx.arc(x, y, r, 0, TAU);
	ctx.fillStyle = fill;
	ctx.fill();
}

function glow(ctx, x, y, r, color, alpha) {
	const g = ctx.createRadialGradient(x, y, 0, x, y, r);
	g.addColorStop(0, rgba(color, alpha));
	g.addColorStop(0.45, rgba(color, alpha * 0.35));
	g.addColorStop(1, rgba(color, 0));
	disc(ctx, x, y, r, g);
}

function blobs(ctx, kind, r, color, scale, squash, count) {
	ctx.fillStyle = color;
	for (const [x, y, s, a] of SPOTS[kind].slice(0, count)) {
		ctx.beginPath();
		ctx.ellipse(x * r, y * r, s * scale * r, s * scale * squash * r, a, 0, TAU);
		ctx.fill();
	}
}

function craters(ctx, kind, r, dark, light) {
	for (const [x, y, s] of SPOTS[kind]) {
		disc(ctx, (x + s * 0.18) * r, (y + s * 0.18) * r, s * r, light);
		disc(ctx, x * r, y * r, s * r * 0.88, dark);
	}
}

function bands(ctx, r, colors, bend) {
	const h = (2 * r) / colors.length;
	ctx.lineWidth = h * 0.72;
	colors.forEach((color, i) => {
		const y = -r + (i + 0.5) * h;
		ctx.strokeStyle = color;
		ctx.beginPath();
		ctx.moveTo(-r, y);
		ctx.bezierCurveTo(-r * 0.4, y + bend * r, r * 0.4, y + bend * r * 0.6, r, y - bend * r * 0.3);
		ctx.stroke();
	});
}

function saturnRing(ctx, r, front) {
	const from = front ? 0 : Math.PI;
	const rings = [
		[1.42, 0.15, 'rgba(174,140,88,.8)'],
		[1.65, 0.24, 'rgba(240,215,160,.95)'],
		[1.91, 0.13, 'rgba(196,164,112,.85)']
	];
	for (const [size, width, color] of rings) {
		ctx.beginPath();
		ctx.ellipse(0, 0, r * size, r * size * 0.34, 0, from, from + Math.PI);
		ctx.lineWidth = r * width;
		ctx.strokeStyle = color;
		ctx.stroke();
	}
}

const TEXTURES = [
	(ctx, r) => {
		blobs(ctx, 0, r, 'rgba(255,250,205,.35)', 1.5, 0.55, 13);
		blobs(ctx, 0, r * 0.8, 'rgba(205,75,0,.3)', 0.7, 0.5, 9);
	},
	(ctx, r) => craters(ctx, 1, r, 'rgba(105,113,130,.5)', 'rgba(255,255,255,.4)'),
	(ctx, r) => craters(ctx, 2, r, 'rgba(82,63,50,.5)', 'rgba(255,232,205,.35)'),
	(ctx, r) =>
		bands(
			ctx,
			r,
			[
				'rgba(255,247,220,.5)',
				'rgba(190,118,58,.32)',
				'rgba(255,235,190,.5)',
				'rgba(180,105,52,.3)',
				'rgba(255,240,205,.4)'
			],
			0.38
		),
	(ctx, r) => {
		blobs(ctx, 4, r, 'rgba(92,28,18,.45)', 1.7, 0.45, 8);
		ctx.fillStyle = 'rgba(255,246,236,.9)';
		ctx.beginPath();
		ctx.ellipse(-r * 0.08, -r * 0.93, r * 0.42, r * 0.19, 0, 0, TAU);
		ctx.fill();
	},
	(ctx, r) => {
		bands(ctx, r, ['#a8734d', '#f5dfbd', '#b87449', '#f8e8cd', '#c98b5c', '#efd4aa', '#96613f'], 0.07);
		ctx.fillStyle = '#c24d2c';
		ctx.beginPath();
		ctx.ellipse(r * 0.32, r * 0.3, r * 0.24, r * 0.14, 0, 0, TAU);
		ctx.fill();
	},
	(ctx, r) =>
		bands(
			ctx,
			r,
			[
				'rgba(170,130,75,.6)',
				'rgba(255,240,196,.6)',
				'rgba(190,150,90,.55)',
				'rgba(250,226,170,.6)',
				'rgba(160,120,70,.5)'
			],
			0.08
		),
	(ctx, r) => {
		blobs(ctx, 7, r, '#4c9a5b', 1.9, 0.6, 8);
		blobs(ctx, 7, r * 0.75, '#b9a565', 0.8, 0.6, 6);
		ctx.save();
		ctx.rotate(1.9);
		blobs(ctx, 7, r, 'rgba(255,255,255,.62)', 1.6, 0.22, 11);
		ctx.restore();
	}
];

function sphere(ctx, kind, x, y, r) {
	ctx.save();
	ctx.translate(x, y);
	if (kind === 6) {
		ctx.rotate(-0.32);
		saturnRing(ctx, r, false);
	}
	ctx.save();
	ctx.beginPath();
	ctx.arc(0, 0, r, 0, TAU);
	ctx.clip();
	const base = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r * 1.15);
	BASE[kind].forEach((color, i) => base.addColorStop(i / 2, color));
	ctx.fillStyle = base;
	ctx.fillRect(-r, -r, 2 * r, 2 * r);
	TEXTURES[kind](ctx, r);
	if (kind === 1) {
		// The night side covers everything except a crescent along the right limb.
		ctx.rotate(-0.4);
		ctx.beginPath();
		ctx.arc(0, 0, r * 1.02, Math.PI / 2, -Math.PI / 2);
		ctx.ellipse(0, 0, r * 0.32, r * 1.02, 0, -Math.PI / 2, Math.PI / 2);
		ctx.closePath();
		ctx.fillStyle = 'rgba(17,25,48,.84)';
		ctx.fill();
	} else if (kind !== 0) {
		const shade = ctx.createRadialGradient(-r * 0.42, -r * 0.48, r * 0.2, -r * 0.2, -r * 0.2, r * 1.35);
		shade.addColorStop(0, 'rgba(255,255,255,.3)');
		shade.addColorStop(0.35, 'rgba(255,255,255,0)');
		shade.addColorStop(0.7, 'rgba(5,8,25,.32)');
		shade.addColorStop(1, 'rgba(3,5,18,.86)');
		ctx.fillStyle = shade;
		ctx.fillRect(-r, -r, 2 * r, 2 * r);
	}
	ctx.restore();
	if (kind === 6) saturnRing(ctx, r, true);
	else {
		ctx.beginPath();
		ctx.arc(0, 0, r, 0, TAU);
		ctx.lineWidth = Math.max(0.5, r * 0.05);
		ctx.strokeStyle = kind === 7 ? 'rgba(160,222,255,.75)' : 'rgba(255,240,215,.4)';
		ctx.stroke();
	}
	ctx.restore();
}

export function twin66(canvas, options = {}) {
	const { dark = true, roll = 0, tilt = 55, natal = [], match = [], phase = 1, selected = -1, hover = -1 } = options;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const ctx = w > 0 && h > 0 ? canvas.getContext('2d') : null;
	if (!ctx) return () => -1;

	const dpr = clamp(finite(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(w * dpr);
	const bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;

	const cx = w / 2;
	const cy = h / 2;
	const R = Math.min(w, h) * 0.465;
	const unit = Math.max(0.6, R / 300);
	const angle = clamp(finite(tilt, 55), 15, 90) * RAD;
	const sinT = Math.sin(angle);
	const cosT = Math.cos(angle);
	const spin = finite(roll);
	const t = clamp(finite(phase, 1), 0, 1);
	const colors = dark ? DARK_COLORS : LIGHT_COLORS;
	const ink = dark ? '#f3dda6' : '#65451f';
	const gold = dark ? '#e9bd62' : '#a87432';
	const azimuth = (lon) => (180 + lon + spin) * RAD;
	const project = (a, r, z = 0) => ({
		x: cx + Math.cos(a) * r * R,
		y: cy - Math.sin(a) * r * R * sinT - z * R * cosT
	});

	const starts = GLYPHS.map((_, i) => finite(natal[i]));
	const deltas = starts.map((lon, i) => shortest(lon, finite(match[i], lon)));
	const current = starts.map((lon, i) => lon + deltas[i] * t);
	const track = (i) => 0.7 - i * 0.052;
	const ball = Math.max(6, R * 0.052);

	// Each lane moves the same distance on screen at any tilt, so stacks never flatten.
	const laneOf = lanes(current);
	const points = current.map((lon, i) => {
		const a = azimuth(lon);
		const p = project(a, 0.82);
		const inward = laneOf[i] * 0.105 * R;
		return { x: p.x - Math.cos(a) * inward, y: p.y + Math.sin(a) * inward };
	});
	separate(points, cx, cy, R * 0.105, R * 0.16, R * 0.83);

	const ring = (r, z = 0) => {
		ctx.beginPath();
		ctx.ellipse(cx, cy - z * R * cosT, r * R, r * R * sinT, 0, 0, TAU);
	};
	const line = (color, width) => {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
	};

	ctx.save();
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.clearRect(0, 0, w, h);
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';

	// Sky
	const sky = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) / 2);
	const skyStops = dark ? ['#192850', '#0b142f', '#050a1b'] : ['#fffaf0', '#f6ebd6', '#e7d3b1'];
	skyStops.forEach((color, i) => sky.addColorStop(i / 2, color));
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);
	for (const [x, y, s, a] of STARS) {
		disc(
			ctx,
			x * w,
			y * h,
			s * Math.max(0.65, unit),
			dark ? `rgba(225,234,255,${a})` : `rgba(145,100,45,${a * 0.32})`
		);
	}

	// Disk body and its lower edge
	ring(1, -0.04);
	ctx.fillStyle = dark ? '#5f4521' : '#94683a';
	ctx.fill();
	line(rgba(gold, 0.6), unit);
	ring(1);
	const plate = ctx.createLinearGradient(cx - R, cy - R * sinT, cx + R, cy + R * sinT);
	const plateStops = dark ? ['#22335f', '#0e1838', '#1a2549'] : ['#fffaf0', '#efdfc2', '#f9efdc'];
	plateStops.forEach((color, i) => plate.addColorStop(i / 2, color));
	ctx.fillStyle = plate;
	ctx.fill();

	// Sign band
	for (let i = 0; i < 12; i++) {
		const a0 = -azimuth(i * 30);
		const a1 = -azimuth(i * 30 + 30);
		ctx.beginPath();
		ctx.ellipse(cx, cy, R * 0.99, R * 0.99 * sinT, 0, a0, a1, true);
		ctx.ellipse(cx, cy, R * 0.885, R * 0.885 * sinT, 0, a1, a0, false);
		ctx.closePath();
		ctx.fillStyle = rgba(ELEMENTS[i % 4], (dark ? 0.12 : 0.18) + (i % 2) * 0.05);
		ctx.fill();
		line(rgba(gold, 0.45), unit * 0.8);
		const p = project(azimuth(i * 30 + 15), 0.938);
		ctx.save();
		ctx.translate(p.x, p.y);
		ctx.scale(1, Math.max(0.58, sinT));
		ctx.font = `${Math.max(9, R * 0.078)}px ${FONT}`;
		ctx.fillStyle = ink;
		ctx.fillText(SIGNS[i] + TEXT, 0, 0);
		ctx.restore();
	}

	// Fine degree ticks, one path per length
	for (const [step, length, alpha] of [
		[R < 170 ? 2 : 1, 0.012, 0.4],
		[5, 0.021, 0.65],
		[10, 0.032, 0.95]
	]) {
		ctx.beginPath();
		for (let d = 0; d < 360; d += step) {
			const a = azimuth(d);
			const p = project(a, 0.885);
			const q = project(a, 0.885 - length);
			ctx.moveTo(p.x, p.y);
			ctx.lineTo(q.x, q.y);
		}
		line(rgba(gold, alpha), unit * 0.75);
	}
	for (const [r, alpha, width] of [
		[1, 1, 2],
		[0.99, 0.5, 0.7],
		[0.885, 0.85, 1.1],
		[0.77, 0.22, 0.7]
	]) {
		ring(r);
		line(rgba(gold, alpha), unit * width);
	}
	for (let i = 0; i < 7; i++) {
		ring(track(i));
		line(rgba(colors[i], i === selected ? 0.4 : 0.13), unit * 0.7);
	}

	// Golden galaxy, drawn in two halves around Earth
	ctx.save();
	ctx.translate(cx, cy);
	ctx.scale(1, sinT);
	glow(ctx, 0, 0, R * 0.6, dark ? '#ffc863' : '#d79a45', dark ? 0.42 : 0.34);
	ctx.restore();
	const tones = dark ? ['#fff0bf', '#ffcb69', '#d98f3e'] : ['#b9853c', '#94602a', '#d3a355'];
	const dust = (near) => {
		tones.forEach((tone, k) => {
			ctx.fillStyle = rgba(tone, dark ? 0.72 - k * 0.12 : 0.5);
			for (const grain of DUST) {
				const a = grain.a + spin * RAD;
				if (grain.tone !== k || Math.sin(a) < 0 !== near) continue;
				const p = project(a, grain.r, grain.z);
				const s = grain.s * Math.max(0.7, unit);
				ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
			}
		});
	};
	dust(false);
	const earthY = cy - R * 0.025 * cosT;
	glow(ctx, cx, earthY, R * 0.24, dark ? '#8fd4ff' : '#5fa9dc', dark ? 0.75 : 0.5);
	sphere(ctx, 7, cx, earthY, R * 0.082);
	dust(true);

	// Difference arcs and natal markers, each planet on its own track
	const focus = selected >= 0 ? selected : hover;
	const arc = (i, delta, lift) => {
		const steps = Math.max(2, Math.ceil(Math.abs(delta) / 3));
		ctx.beginPath();
		for (let k = 0; k <= steps; k++) {
			const f = k / steps;
			const p = project(azimuth(starts[i] + delta * f), track(i), lift * Math.sin(Math.PI * f));
			if (k) ctx.lineTo(p.x, p.y);
			else ctx.moveTo(p.x, p.y);
		}
	};
	for (let i = 0; i < 7; i++) {
		const active = i === selected || i === hover;
		const fade = focus < 0 || active ? 1 : 0.42;
		const color = colors[i];
		const a = azimuth(current[i]);
		const rim = project(a, 0.885);
		const inner = project(a, track(i));
		ctx.beginPath();
		ctx.moveTo(rim.x, rim.y);
		ctx.lineTo(points[i].x, points[i].y);
		ctx.lineTo(inner.x, inner.y);
		line(rgba(color, 0.42 * fade), unit * 0.9);
		disc(ctx, rim.x, rim.y, unit * 2.2, rgba(color, fade));

		ctx.setLineDash([unit * 3, unit * 5]);
		arc(i, deltas[i], 0);
		line(rgba(color, 0.4 * fade), unit);
		ctx.setLineDash([]);
		const goal = project(azimuth(starts[i] + deltas[i]), track(i));
		disc(ctx, goal.x, goal.y, unit * 1.8, rgba(color, 0.7 * fade));

		const lift = Math.min(0.06, Math.abs(deltas[i] * t) * 0.0012);
		arc(i, deltas[i] * t, lift);
		line(rgba(color, 0.2 * fade), unit * (active ? 10 : 6));
		line(rgba(color, 0.95 * fade), unit * (active ? 3 : 1.8));

		const n = project(azimuth(starts[i]), track(i));
		ctx.beginPath();
		ctx.arc(n.x, n.y, Math.max(3, R * 0.018) * (active ? 1.25 : 1), 0, TAU);
		ctx.fillStyle = dark ? '#0c1633' : '#fff8ea';
		ctx.fill();
		line(rgba(color, fade), Math.max(1.2, unit * 1.8));
	}

	// Candidate spheres, far to near
	const order = points.map((_, i) => i).sort((a, b) => points[a].y - points[b].y);
	for (const i of order) {
		const { x, y } = points[i];
		const isSelected = i === selected;
		const isHover = i === hover;
		const r = ball * SIZES[i] * (isSelected ? 1.16 : isHover ? 1.08 : 1);
		if (i === 0) glow(ctx, x, y, r * 2.5, '#ffb52e', dark ? 0.85 : 0.6);
		else glow(ctx, x, y, r * 1.8, dark ? colors[i] : '#4b3012', dark ? 0.3 : 0.28);
		if (isSelected) glow(ctx, x, y, r * 2.7, colors[i], 0.6);
		sphere(ctx, i, x, y, r);
		if (isSelected || isHover) {
			ctx.beginPath();
			ctx.arc(x, y, r * 1.45, 0, TAU);
			line(rgba(colors[i], isSelected ? 1 : 0.7), unit * (isSelected ? 2.2 : 1.3));
		}
		if (isSelected) {
			ctx.beginPath();
			for (let k = 0; k < 4; k++) {
				const a = (k * Math.PI) / 2 + Math.PI / 4;
				ctx.moveTo(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6);
				ctx.lineTo(x + Math.cos(a) * r * 1.9, y + Math.sin(a) * r * 1.9);
			}
			line(colors[i], unit * 2);
		}
	}

	// Glyphs sit beside the lane direction, where stacked neighbours leave room
	for (const i of order) {
		const { x, y } = points[i];
		const d = Math.hypot(x - cx, y - cy) || 1;
		const size = Math.max(11, R * 0.072);
		const offset = ball * (i === 6 ? 1.75 : SIZES[i] + 0.35) + size * 0.42;
		const gx = clamp(x - ((y - cy) / d) * offset, size, w - size);
		const gy = clamp(y + ((x - cx) / d) * offset, size, h - size);
		ctx.font = `600 ${size}px ${FONT}`;
		ctx.lineWidth = Math.max(2, size * 0.2);
		ctx.strokeStyle = dark ? 'rgba(6,11,29,.85)' : 'rgba(255,249,236,.9)';
		ctx.strokeText(GLYPHS[i] + TEXT, gx, gy);
		ctx.fillStyle = colors[i];
		ctx.fillText(GLYPHS[i] + TEXT, gx, gy);
	}
	ctx.restore();

	const reach = Math.max(22, ball * 1.5);
	return (x, y) => {
		if (!(x >= 0 && y >= 0 && x <= w && y <= h)) return -1;
		let best = -1;
		let distance = reach;
		points.forEach((p, i) => {
			const d = Math.hypot(x - p.x, y - p.y);
			if (d <= distance) {
				distance = d;
				best = i;
			}
		});
		return best;
	};
}
