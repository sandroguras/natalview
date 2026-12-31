// tiles65.mjs: raised glass magic square, orthographic, Canvas2D only.
const PLATE = 0.4; // half width of a tile, in cells
const THICK = 0.11; // glass thickness, in cells
const LIFT = 0.05; // thread height above the glass
const DIGIT = 0.44; // numeral size, in cells
const SANS = '"Avenir Next", system-ui, sans-serif';

const DARK = {
	sky: ['#17264d', '#0b1430', '#050918'],
	star: [240, 204, 128],
	floor: [92, 122, 190],
	floorAlpha: 0.1,
	grid: [214, 178, 104],
	jewels: [
		[52, 104, 214],
		[30, 158, 170],
		[48, 168, 112],
		[138, 92, 210],
		[204, 64, 108]
	],
	sheen: [255, 255, 255],
	shade: [4, 8, 24],
	glass: 0.56,
	ink: '#fff8e6',
	halo: 'rgba(6,11,30,0.82)',
	gold: [255, 211, 112],
	core: '#fff0bd',
	rose: '#f5a3b8',
	stem: [226, 196, 134]
};

const LIGHT = {
	sky: ['#fffdf6', '#f8f0df', '#ebdcc0'],
	star: [160, 112, 52],
	floor: [160, 120, 64],
	floorAlpha: 0.08,
	grid: [146, 101, 46],
	jewels: [
		[92, 138, 222],
		[66, 176, 184],
		[92, 186, 136],
		[164, 128, 220],
		[222, 108, 140]
	],
	sheen: [255, 255, 255],
	shade: [84, 54, 24],
	glass: 0.52,
	ink: '#2b1c10',
	halo: 'rgba(255,250,238,0.85)',
	gold: [190, 128, 28],
	core: '#8a5608',
	rose: '#a5345a',
	stem: [140, 98, 48]
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function jewel(stops, t) {
	const p = clamp(t, 0, 1) * (stops.length - 1);
	const i = Math.min(stops.length - 2, Math.floor(p));
	return mix(stops[i], stops[i + 1], p - i);
}

// Stay level across a tile, then climb in the gap between tiles.
function ramp(f) {
	const t = clamp((f - 0.38) / 0.24, 0, 1);
	return t * t * (3 - 2 * t);
}

function polygon(ctx, points) {
	ctx.beginPath();
	points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
	ctx.closePath();
}

// Vertical span of a convex polygon at a given x.
function spanAt(points, x) {
	let lo = Infinity;
	let hi = -Infinity;
	for (let i = 0; i < points.length; i++) {
		const [ax, ay] = points[i];
		const [bx, by] = points[(i + 1) % points.length];
		if (x < Math.min(ax, bx) || x > Math.max(ax, bx)) continue;
		const ys = ax === bx ? [ay, by] : [ay + ((by - ay) * (x - ax)) / (bx - ax)];
		lo = Math.min(lo, ...ys);
		hi = Math.max(hi, ...ys);
	}
	return [lo, hi];
}

// Largest scale at which every point, with its pixel offset and padding, fits.
// A point is [u, v, padX, padY, offsetX, offsetY].
function fit(points, W, H, margin) {
	const extent = (s) => {
		let x0 = Infinity,
			x1 = -Infinity,
			y0 = Infinity,
			y1 = -Infinity;
		for (const [u, v, px = 0, py = 0, ox = 0, oy = 0] of points) {
			x0 = Math.min(x0, s * u + ox - px);
			x1 = Math.max(x1, s * u + ox + px);
			y0 = Math.min(y0, s * v + oy - py);
			y1 = Math.max(y1, s * v + oy + py);
		}
		return [x0, x1, y0, y1];
	};
	let lo = 0;
	let hi = Math.max(W, H);
	for (let i = 0; i < 32; i++) {
		const s = (lo + hi) / 2;
		const [x0, x1, y0, y1] = extent(s);
		if (x1 - x0 <= W - 2 * margin && y1 - y0 <= H - 2 * margin) lo = s;
		else hi = s;
	}
	const [x0, x1, y0, y1] = extent(lo);
	return { s: lo, cx: W / 2 - (x0 + x1) / 2, cy: H / 2 - (y0 + y1) / 2 };
}

function backdrop(ctx, W, H, theme, dark) {
	const g = ctx.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H / 2, Math.hypot(W, H) * 0.56);
	theme.sky.forEach((color, i) => g.addColorStop(i / 2, color));
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, W, H);
	let seed = 6507;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	const count = clamp(Math.round((W * H) / 5200), 24, 150);
	for (let i = 0; i < count; i++) {
		const x = random() * W;
		const y = random() * H;
		const r = 0.35 + random() ** 3 * 1.1;
		ctx.fillStyle = rgba(theme.star, (0.18 + random() * 0.55) * (dark ? 1 : 0.45));
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
	}
}

// Sample the polylines, stopping at the revealed share of their grid length.
function reveal(paths, phase) {
	const lengthOf = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
	let total = 0;
	for (const path of paths) {
		for (let i = 1; i < path.length; i++) total += lengthOf(path[i - 1], path[i]);
	}
	const limit = phase >= 1 ? Infinity : phase * total;
	const lines = [];
	const knots = [];
	let travelled = 0;
	let tip = null;
	if (!(phase > 0)) return { lines, knots, tip };
	for (const path of paths) {
		if (!path.length || travelled > limit) continue;
		const line = [path[0]];
		knots.push(path[0]);
		for (let i = 1; i < path.length; i++) {
			const a = path[i - 1];
			const b = path[i];
			const length = lengthOf(a, b);
			if (!length) continue;
			const share = clamp((limit - travelled) / length, 0, 1);
			const steps = Math.max(1, Math.ceil((length * share) / 0.06));
			for (let k = 1; share > 0 && k <= steps; k++) {
				const t = (share * k) / steps;
				line.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
			}
			travelled += length;
			if (share < 1) break;
			knots.push(b);
		}
		lines.push(line);
		if (phase < 1) tip = line[line.length - 1];
	}
	return { lines, knots, tip };
}

export function tiles65(canvas, options) {
	const {
		dark = true,
		roll = 0,
		tilt = 50,
		values = [],
		paths = [],
		phase = 1,
		selected = -1,
		hover = -1,
		flat = false,
		showSums = false
	} = options;
	const W = canvas.clientWidth;
	const H = canvas.clientHeight;
	const n = Math.round(Math.sqrt(values.length));
	const ctx = canvas.getContext('2d');
	if (!ctx || !(W > 0) || !(H > 0) || n < 2 || n * n !== values.length) return () => -1;

	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const bw = Math.round(W * dpr);
	const bh = Math.round(H * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	ctx.setTransform(bw / W, 0, 0, bh / H, 0, 0);
	ctx.globalAlpha = 1;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'butt';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';

	const theme = dark ? DARK : LIGHT;
	const mid = (n - 1) / 2;
	const half = n / 2;
	const azimuth = flat ? 0 : (roll * Math.PI) / 180;
	const elevation = (clamp(tilt, 15, 88) * Math.PI) / 180;
	const ca = Math.cos(azimuth);
	const sa = Math.sin(azimuth);
	const st = flat ? 1 : Math.sin(elevation);
	const ct = flat ? 0 : Math.cos(elevation);
	const unit = (x, y, z) => [x * ca - y * sa, (x * sa + y * ca) * st - z * ct];

	const rank = (v) => (v - 1) / (n * n - 1);
	const heights = values.map((v) => (flat ? 0 : 0.3 + n * 0.32 * rank(v)));
	const heightAt = (col, row) => {
		const c = clamp(col, 0, n - 1);
		const r = clamp(row, 0, n - 1);
		const c0 = Math.min(n - 2, Math.floor(c));
		const r0 = Math.min(n - 2, Math.floor(r));
		const fc = ramp(c - c0);
		const fr = ramp(r - r0);
		const k = r0 * n + c0;
		const far = heights[k] * (1 - fc) + heights[k + 1] * fc;
		const near = heights[k + n] * (1 - fc) + heights[k + n + 1] * fc;
		return far * (1 - fr) + near * fr;
	};
	const threadUnit = ([c, r]) => unit(c - mid, r - mid, heightAt(c, r) + LIFT);

	// Row and column sums sit on the edges nearest the viewer.
	const sumFont = clamp(Math.min(W, H) * 0.024, 8, 14);
	const rowSide = sa >= -0.25 ? 1 : -1;
	const colSide = ca >= -0.25 ? 1 : -1;
	const sumLabels = (scale) => {
		if (!showSums) return [];
		const labels = [];
		for (const isRow of [true, false]) {
			const sums = Array.from({ length: n }, (_, i) => {
				let sum = 0;
				for (let j = 0; j < n; j++) sum += values[isRow ? i * n + j : j * n + i];
				return sum;
			});
			const w = Math.max(...sums.map((v) => String(v).length)) * sumFont * 0.62;
			const h = sumFont;
			const out = isRow ? unit(rowSide, 0, 0) : unit(0, colSide, 0);
			const norm = Math.hypot(out[0], out[1]);
			const ex = out[0] / norm;
			const ey = out[1] / norm;
			const step = isRow ? unit(0, 1, 0) : unit(1, 0, 0);
			const gap = Math.max((Math.abs(step[0]) * scale) / w, (Math.abs(step[1]) * scale) / h);
			const stagger = clamp((1.05 - gap) * 4, 0, 1);
			const reach = (Math.abs(ex) * w + Math.abs(ey) * h) / 2;
			sums.forEach((sum, i) => {
				const edge = half + 0.08;
				const [u, v] = isRow ? unit(rowSide * edge, i - mid, 0) : unit(i - mid, colSide * edge, 0);
				const push = reach + 4 + (i % 2 ? stagger * (2 * reach + 2) : 0);
				labels.push({ text: String(sum), isRow, i, box: [u, v, w / 2, h / 2, ex * push, ey * push] });
			});
		}
		return labels;
	};

	const corners = [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	];
	const bounds = corners.map(([x, y]) => [...unit(x * half, y * half, 0), 2, 2]);
	values.forEach((_, i) => {
		const x = (i % n) - mid;
		const y = Math.floor(i / n) - mid;
		for (const [dx, dy] of corners) {
			const [u, v] = unit(x + dx * PLATE, y + dy * PLATE, heights[i]);
			bounds.push([u, v, 2, 2], [u, v + THICK * ct, 2, 2]);
		}
		const [u, v] = unit(x, y, heights[i]);
		bounds.push([u - 0.3, v - 0.38, 2, 2], [u + 0.3, v + 0.3, 2, 2]);
	});
	for (const path of paths) for (const point of path) bounds.push([...threadUnit(point), 6, 6]);

	const margin = Math.max(6, Math.min(W, H) * 0.025);
	const loose = fit([...bounds, ...sumLabels(Infinity).map((l) => l.box)], W, H, margin);
	const labels = sumLabels(loose.s);
	const { s, cx, cy } = fit([...bounds, ...labels.map((l) => l.box)], W, H, margin);
	const toScreen = ([u, v]) => [cx + s * u, cy + s * v];
	const at = (x, y, z) => toScreen(unit(x, y, z));

	const active = [selected, hover].filter((i) => Number.isInteger(i) && i >= 0 && i < n * n);
	const litRows = new Set(active.map((i) => Math.floor(i / n)));
	const litCols = new Set(active.map((i) => i % n));

	backdrop(ctx, W, H, theme, dark);

	// Floor, lit row and column, grid lines and coloured shadows.
	const rect = (x0, y0, x1, y1) => [at(x0, y0, 0), at(x1, y0, 0), at(x1, y1, 0), at(x0, y1, 0)];
	polygon(ctx, rect(-half, -half, half, half));
	ctx.fillStyle = rgba(theme.floor, theme.floorAlpha);
	ctx.fill();
	ctx.fillStyle = rgba(theme.gold, dark ? 0.13 : 0.16);
	for (const r of litRows) {
		polygon(ctx, rect(-half, r - half, half, r - half + 1));
		ctx.fill();
	}
	for (const c of litCols) {
		polygon(ctx, rect(c - half, -half, c - half + 1, half));
		ctx.fill();
	}
	for (let i = 0; i <= n; i++) {
		const outer = i === 0 || i === n;
		ctx.strokeStyle = rgba(theme.grid, outer ? 0.55 : 0.2);
		ctx.lineWidth = outer ? 1.1 : 0.6;
		ctx.beginPath();
		ctx.moveTo(...at(i - half, -half, 0));
		ctx.lineTo(...at(i - half, half, 0));
		ctx.moveTo(...at(-half, i - half, 0));
		ctx.lineTo(...at(half, i - half, 0));
		ctx.stroke();
	}
	if (!flat) {
		values.forEach((v, i) => {
			const x = (i % n) - mid;
			const y = Math.floor(i / n) - mid;
			polygon(ctx, rect(x - 0.34, y - 0.34, x + 0.34, y + 0.34));
			ctx.fillStyle = rgba(mix(jewel(theme.jewels, rank(v)), theme.shade, 0.35), 0.2);
			ctx.fill();
		});
	}

	for (const { text, isRow, i, box } of labels) {
		const lit = (isRow ? litRows : litCols).has(i);
		const [x, y] = toScreen(box);
		ctx.font = `${lit ? 700 : 500} ${sumFont}px ${SANS}`;
		ctx.globalAlpha = lit ? 1 : 0.78;
		if (lit) {
			ctx.strokeStyle = theme.halo;
			ctx.lineWidth = 3;
			ctx.strokeText(text, x + box[4], y + box[5]);
		}
		ctx.fillStyle = theme.rose;
		ctx.fillText(text, x + box[4], y + box[5]);
	}
	ctx.globalAlpha = 1;

	// Give each stretch of thread to its tile, so nearer glass covers it.
	const thread = reveal(paths, clamp(phase, 0, 1));
	const cellOf = (c, r) => clamp(Math.round(r), 0, n - 1) * n + clamp(Math.round(c), 0, n - 1);
	const runs = values.map(() => []);
	for (const line of thread.lines) {
		let current = -1;
		for (let i = 1; i < line.length; i++) {
			const a = line[i - 1];
			const b = line[i];
			const cell = cellOf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
			if (cell !== current) runs[cell].push([toScreen(threadUnit(a))]);
			runs[cell][runs[cell].length - 1].push(toScreen(threadUnit(b)));
			current = cell;
		}
	}
	const joined = new Set(
		thread.knots
			.filter(([c, r]) => Number.isInteger(c) && Number.isInteger(r))
			.filter(([c, r]) => c >= 0 && r >= 0 && c < n && r < n)
			.map(([c, r]) => r * n + c)
	);
	const threadWidth = clamp(s * 0.035, 1.1, 2.4);
	const passes = [
		[rgba(theme.gold, dark ? 0.14 : 0.12), Math.min(10, threadWidth * 5)],
		[rgba(theme.gold, dark ? 0.38 : 0.34), threadWidth * 2.4],
		[theme.core, threadWidth]
	];

	const digit = clamp(s * (flat ? DIGIT : 0.3), 8, 36);
	const drop = THICK * ct * s;
	const depth = (i) => ((i % n) - mid) * sa + (Math.floor(i / n) - mid) * ca;
	const order = values.map((_, i) => i).sort((a, b) => depth(a) - depth(b));
	const normals = [
		[0, -1],
		[1, 0],
		[0, 1],
		[-1, 0]
	];
	const targets = [];

	for (const i of order) {
		const row = Math.floor(i / n);
		const col = i % n;
		const x = col - mid;
		const y = row - mid;
		const z = heights[i];
		const isActive = active.includes(i);
		const lit = litRows.has(row) || litCols.has(col);
		const strength = isActive ? 1.45 : lit ? 1.2 : active.length ? 0.72 : 1;
		const color = jewel(theme.jewels, rank(values[i]));
		const top = corners.map(([dx, dy]) => at(x + dx * PLATE, y + dy * PLATE, z));
		const [px, py] = at(x, y, z);

		if (!flat) {
			const [fx, fy] = at(x, y, 0);
			ctx.strokeStyle = rgba(theme.stem, lit ? 0.95 : 0.55);
			ctx.lineWidth = lit ? 1.4 : 0.9;
			ctx.beginPath();
			ctx.moveTo(fx, fy);
			ctx.lineTo(px, py + drop);
			ctx.stroke();
			ctx.fillStyle = rgba(theme.stem, 0.8);
			ctx.beginPath();
			ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
			ctx.fill();
			normals.forEach(([nx, ny], k) => {
				if (nx * sa + ny * ca <= 1e-6) return;
				const a = top[k];
				const b = top[(k + 1) % 4];
				polygon(ctx, [a, b, [b[0], b[1] + drop], [a[0], a[1] + drop]]);
				ctx.fillStyle = rgba(mix(color, theme.shade, 0.22 + 0.2 * Math.abs(nx)), 0.82);
				ctx.fill();
			});
		}

		const glass = ctx.createLinearGradient(top[0][0], top[0][1], top[2][0], top[2][1]);
		const alpha = clamp(theme.glass * strength, 0, 0.92);
		glass.addColorStop(0, rgba(mix(color, theme.sheen, 0.42), alpha));
		glass.addColorStop(0.45, rgba(color, alpha));
		glass.addColorStop(1, rgba(mix(color, theme.shade, dark ? 0.3 : 0.08), alpha));
		polygon(ctx, top);
		ctx.fillStyle = glass;
		ctx.fill();
		ctx.strokeStyle = isActive
			? rgba(theme.gold, 1)
			: rgba(mix(color, theme.sheen, dark ? 0.55 : 0.1), lit ? 0.95 : 0.6);
		ctx.lineWidth = i === selected ? 2.4 : isActive ? 1.8 : 0.9;
		ctx.stroke();
		polygon(ctx, [at(x - 0.34, y - 0.34, z), at(x + 0.1, y - 0.34, z), at(x - 0.34, y + 0.1, z)]);
		ctx.fillStyle = rgba(theme.sheen, dark ? 0.11 : 0.28);
		ctx.fill();

		for (const [style, width] of runs[i].length || joined.has(i) ? passes : []) {
			ctx.strokeStyle = style;
			ctx.lineWidth = width;
			for (const run of runs[i]) {
				ctx.beginPath();
				run.forEach(([rx, ry], k) => (k ? ctx.lineTo(rx, ry) : ctx.moveTo(rx, ry)));
				ctx.stroke();
			}
			if (joined.has(i)) {
				ctx.lineWidth = width * 0.7;
				ctx.beginPath();
				ctx.ellipse(px, py - LIFT * ct * s, s * 0.32, s * 0.32 * st, 0, 0, Math.PI * 2);
				ctx.stroke();
			}
		}

		const text = String(values[i]);
		const ty = py - digit * 0.3 * ct;
		ctx.font = `${lit ? 700 : 600} ${digit}px ${SANS}`;
		ctx.globalAlpha = active.length && !lit ? 0.82 : 1;
		ctx.strokeStyle = theme.halo;
		ctx.lineWidth = Math.max(1.5, digit * 0.16);
		ctx.strokeText(text, px, ty);
		ctx.fillStyle = theme.ink;
		ctx.fillText(text, px, ty);
		ctx.globalAlpha = 1;
		targets.push({ i, top, px, ty, w: text.length * digit * 0.31, h: digit * 0.42 });
	}

	if (thread.tip) {
		const [x, y] = toScreen(threadUnit(thread.tip));
		const radius = threadWidth * 5;
		const spark = ctx.createRadialGradient(x, y, 0, x, y, radius);
		spark.addColorStop(0, theme.core);
		spark.addColorStop(0.3, rgba(theme.gold, 0.7));
		spark.addColorStop(1, rgba(theme.gold, 0));
		ctx.fillStyle = spark;
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, Math.PI * 2);
		ctx.fill();
	}

	// Search from the front, matching what was painted last.
	return function hit(x, y) {
		for (let k = targets.length - 1; k >= 0; k--) {
			const t = targets[k];
			if (Math.abs(x - t.px) <= t.w && Math.abs(y - t.ty) <= t.h) return t.i;
			const [lo, hi] = spanAt(t.top, x);
			if (y >= lo && y <= hi + drop) return t.i;
		}
		return -1;
	};
}
