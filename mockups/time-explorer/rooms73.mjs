// rooms73.mjs
// Usage: const hit = rooms73(canvas, options); hit(x, y) => axis * 12 + sign, or -1.
// hit.points lists the glyphs actually drawn: { id, axis, sign, x, y, r, depth, face }.
const TAU = Math.PI * 2;
const DISTANCE = 6;
const FOCAL = 0.72;
const NEAR = 0.6;
const PITCH = 5;
const NODES = 10;
const EDGES = [];
for (let i = 0; i < 8; i++) {
	for (let bit = 1; bit < 8; bit *= 2) if (!(i & bit)) EDGES.push([i, i | bit]);
}
const CORNERS = Array.from({ length: 8 }, (_, i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);

const THEMES = {
	dark: {
		sky: ['#141a3d', '#0a1029', '#040714'],
		mist: [
			[124, 82, 190],
			[66, 84, 176],
			[150, 84, 160]
		],
		mistAlpha: 0.2,
		star: [226, 232, 255],
		lattice: [132, 152, 224],
		node: [190, 208, 255],
		axes: [
			[255, 205, 104],
			[158, 212, 255],
			[255, 146, 176]
		],
		ink: [255, 255, 255],
		edge: [255, 208, 112],
		core: [255, 255, 255],
		face: [214, 226, 255],
		outline: [6, 10, 28]
	},
	light: {
		sky: ['#fffaf0', '#f5ead6', '#e6d3b4'],
		mist: [
			[214, 170, 110],
			[232, 196, 160],
			[196, 156, 130]
		],
		mistAlpha: 0.22,
		star: [142, 100, 48],
		lattice: [150, 110, 62],
		node: [146, 98, 40],
		axes: [
			[158, 102, 12],
			[52, 104, 150],
			[170, 62, 92]
		],
		ink: [62, 40, 18],
		edge: [190, 132, 40],
		core: [255, 255, 255],
		face: [255, 255, 255],
		outline: [255, 249, 236]
	}
};

function randomFrom(seed) {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const STARS = (() => {
	const random = randomFrom(7300);
	return Array.from({ length: 2600 }, () => {
		const y = random() * 2 - 1;
		const angle = random() * TAU;
		const ring = Math.sqrt(1 - y * y);
		const light = random();
		return [ring * Math.cos(angle), y, ring * Math.sin(angle), 0.2 + light * 0.65, 0.5 + light ** 5 * 1.5];
	});
})();

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const finite = (value, fallback) => (Number.isFinite(value) ? value : fallback);
const mod12 = (value) => ((Math.trunc(finite(value, 0)) % 12) + 12) % 12;
const rgba = (color, alpha) => `rgba(${color[0]},${color[1]},${color[2]},${clamp(alpha, 0, 1).toFixed(3)})`;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function makeCamera(w, h, roll, tilt, zoom) {
	const a = (roll * Math.PI) / 180;
	const t = (tilt * Math.PI) / 180;
	const size = Math.min(w, h);
	const right = [Math.cos(a), 0, -Math.sin(a)];
	const up = [-Math.sin(t) * Math.sin(a), Math.cos(t), -Math.sin(t) * Math.cos(a)];
	const toward = [Math.cos(t) * Math.sin(a), Math.sin(t), Math.cos(t) * Math.cos(a)];
	const focal = size * FOCAL * zoom;
	const view = (p) => [dot(p, right), dot(p, up), DISTANCE - dot(p, toward)];
	const screen = (v) => [w / 2 + (focal * v[0]) / v[2], h / 2 - (focal * v[1]) / v[2]];
	return { w, h, size, zoom, focal, right, up, toward, view, screen };
}

// Clip a camera-space segment before dividing by depth.
function clipNear(a, b) {
	if (a[2] < NEAR && b[2] < NEAR) return null;
	if (a[2] >= NEAR && b[2] >= NEAR) return [a, b];
	const t = (NEAR - a[2]) / (b[2] - a[2]);
	const cut = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR];
	return a[2] < NEAR ? [cut, b] : [a, cut];
}

// Distance from the centre to the cube silhouette along a screen direction.
function silhouette(corners, ux, uy) {
	let far = 0;
	for (let i = 0; i < 8; i++) {
		for (let j = i + 1; j < 8; j++) {
			const [ax, ay] = corners[i];
			const ex = corners[j][0] - ax;
			const ey = corners[j][1] - ay;
			const den = ux * ey - uy * ex;
			if (Math.abs(den) < 1e-9) continue;
			const along = (ax * uy - ay * ux) / den;
			if (along >= 0 && along <= 1) far = Math.max(far, (ax * ey - ay * ex) / den);
		}
	}
	return far;
}

function layout(camera, signs) {
	const { w, h, size, zoom, focal, right, up, toward } = camera;
	const points = [];
	const rays = [];
	const smallest = clamp(size * 0.02, 4.4, 10);
	const largest = size * 0.04 + 2;
	const pad = size * 0.045 + 5;
	const faceRadius = size * 0.05 * zoom;
	const corners = CORNERS.map((p) => {
		const [x, y] = camera.screen(camera.view(p));
		return [x - w / 2, y - h / 2];
	});
	const inside = (x, y, r) => x >= r && y >= r && x <= w - r && y <= h - r;
	const free = (x, y, r) => points.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r + 0.5);

	for (let axis = 0; axis < 3; axis++) {
		const side = toward[axis] >= 0 ? 1 : -1;
		const v = camera.view([0, 1, 2].map((i) => (i === axis ? side : 0)));
		const [x, y] = camera.screen(v);
		points.push({
			id: axis * 12 + signs[axis],
			axis,
			sign: signs[axis],
			x,
			y,
			r: faceRadius,
			depth: v[2],
			face: true
		});
	}

	for (let axis = 0; axis < 3; axis++) {
		for (const side of [1, -1]) {
			const sx = side * right[axis];
			const sy = -side * up[axis];
			const spread = Math.hypot(sx, sy);
			const ux = spread > 1e-5 ? sx / spread : 0;
			const uy = spread > 1e-5 ? sy / spread : side;
			const facing = side * toward[axis];
			const count = side > 0 ? 6 : 5;
			const edgeX = Math.abs(ux) > 1e-6 ? (w / 2 - pad) / Math.abs(ux) : Infinity;
			const edgeY = Math.abs(uy) > 1e-6 ? (h / 2 - pad) / Math.abs(uy) : Infinity;
			const edge = Math.min(edgeX, edgeY) * Math.max(1, zoom);
			const vanishing = facing < -1e-6 ? (focal * spread) / -facing : Infinity;
			const face = points[axis];
			const hasFace = side === (toward[axis] >= 0 ? 1 : -1);
			const faceReach = hasFace ? Math.hypot(face.x - w / 2, face.y - h / 2) + faceRadius : 0;
			const start = Math.min(edge, Math.max(silhouette(corners, ux, uy) + 2, faceReach) + smallest + 2);
			const needed = start + (count - 1) * smallest * 2.15;
			const end = Math.min(edge, Math.max(vanishing * 0.9, needed));
			const worldAt = (r) => {
				const den = focal * spread + r * facing;
				return den > 1e-6 ? (r * DISTANCE) / den : Infinity;
			};
			const s0 = worldAt(start);
			const s1 = worldAt(end);
			const perspective = Number.isFinite(s0) && Number.isFinite(s1);
			// Even steps in space, softened by even steps on screen so distant signs stay legible.
			const radii = Array.from({ length: count }, (_, i) => {
				const t = i / (count - 1);
				const linear = start + (end - start) * t;
				if (!perspective) return linear;
				const s = s0 + (s1 - s0) * t;
				const real = (focal * spread * s) / Math.max(1e-6, DISTANCE - facing * s);
				return (linear + clamp(real, start, end)) / 2;
			});
			rays.push({ axis, side, ux, uy, start, end, count, radii, facing, worldAt });
		}
	}

	// Inner signs claim space first. A crowded sign steps sideways from its axis.
	for (let k = 0; k < 6; k++) {
		for (const ray of rays) {
			if (k >= ray.count) continue;
			const { axis, side, ux, uy, radii, facing } = ray;
			const distance = radii[k];
			const s = ray.worldAt(distance);
			const depth = Number.isFinite(s) ? Math.max(NEAR, DISTANCE - s * facing) : 40;
			const before = k > 0 ? distance - radii[k - 1] : Infinity;
			const after = k < ray.count - 1 ? radii[k + 1] - distance : Infinity;
			const ideal = Math.min((0.3 * focal) / depth, Math.min(before, after) * 0.47, largest);
			const bx = w / 2 + ux * distance;
			const by = h / 2 + uy * distance;
			if (!inside(bx, by, smallest)) continue;
			const sign = mod12(signs[axis] + side * (k + 1));
			let placed = null;
			for (const r of [Math.max(smallest, ideal), smallest]) {
				for (let n = 0; n <= 12 && !placed; n++) {
					const offset = Math.ceil(n / 2) * (n % 2 ? 1 : -1) * r * 2.15;
					const x = bx - uy * offset;
					const y = by + ux * offset;
					if (inside(x, y, r) && free(x, y, r)) placed = { x, y, r };
				}
				if (placed) break;
			}
			if (placed) points.push({ id: axis * 12 + sign, axis, sign, ...placed, depth, face: false });
		}
	}
	return { points, rays };
}

function glow(ctx, x, y, radius, color, alpha) {
	const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
	gradient.addColorStop(0, rgba(color, alpha));
	gradient.addColorStop(0.4, rgba(color, alpha * 0.36));
	gradient.addColorStop(1, rgba(color, 0));
	ctx.fillStyle = gradient;
	ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawSky(ctx, camera, theme) {
	const { w, h, size, right, up, toward } = camera;
	const reach = Math.hypot(w, h) * 0.62;
	const sky = ctx.createRadialGradient(w / 2, h * 0.46, 0, w / 2, h / 2, reach);
	theme.sky.forEach((color, i) => sky.addColorStop(i / 2, color));
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);
	glow(ctx, w * 0.2, h * 0.27, reach * 0.72, theme.mist[0], theme.mistAlpha);
	glow(ctx, w * 0.84, h * 0.7, reach * 0.68, theme.mist[1], theme.mistAlpha);
	glow(ctx, w * 0.68, h * 0.12, reach * 0.46, theme.mist[2], theme.mistAlpha * 0.6);
	const lens = size * FOCAL;
	for (const star of STARS) {
		const depth = -dot(star, toward);
		if (depth < 0.12) continue;
		const x = w / 2 + (lens * dot(star, right)) / depth;
		const y = h / 2 - (lens * dot(star, up)) / depth;
		if (x < 0 || y < 0 || x > w || y > h) continue;
		ctx.fillStyle = rgba(theme.star, star[3]);
		ctx.fillRect(x, y, star[4], star[4]);
	}
}

function drawLattice(ctx, camera, theme) {
	const { w, h, focal } = camera;
	const at = (i) => (i - (NODES - 1) / 2) * PITCH;
	const fog = (depth) => Math.exp(-depth / 14) * clamp((depth - NEAR) / 4, 0, 1);
	const buckets = Array.from({ length: 10 }, () => []);
	const nodes = [];
	const grid = [];
	for (let i = 0; i < NODES ** 3; i++) {
		const p = [at(i % NODES), at(Math.floor(i / NODES) % NODES), at(Math.floor(i / NODES ** 2))];
		grid.push({ p, v: camera.view(p) });
	}
	const strides = [1, NODES, NODES ** 2];
	grid.forEach(({ p, v }, i) => {
		strides.forEach((stride, axis) => {
			if (Math.floor(i / stride) % NODES === NODES - 1) return;
			const cut = clipNear(v, grid[i + stride].v);
			if (!cut) return;
			const [ax, ay] = camera.screen(cut[0]);
			const [bx, by] = camera.screen(cut[1]);
			if (Math.max(ax, bx) < 0 || Math.max(ay, by) < 0 || Math.min(ax, bx) > w || Math.min(ay, by) > h) return;
			const strength = fog((cut[0][2] + cut[1][2]) / 2);
			buckets[clamp(Math.floor(strength * 14), 0, 9)].push(ax, ay, bx, by);
			const middle = camera.view(p.map((value, n) => value + (n === axis ? PITCH / 2 : 0)));
			if (middle[2] > 2) nodes.push({ v: middle, light: true });
		});
		if (v[2] > 1.8) nodes.push({ v, p, light: false });
	});
	ctx.lineWidth = 0.65;
	buckets.forEach((lines, i) => {
		if (!lines.length) return;
		ctx.strokeStyle = rgba(theme.lattice, 0.055 + i * 0.045);
		ctx.beginPath();
		for (let n = 0; n < lines.length; n += 4) {
			ctx.moveTo(lines[n], lines[n + 1]);
			ctx.lineTo(lines[n + 2], lines[n + 3]);
		}
		ctx.stroke();
	});
	nodes.sort((a, b) => b.v[2] - a.v[2]);
	for (const node of nodes) {
		const [x, y] = camera.screen(node.v);
		if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue;
		const depth = node.v[2];
		const alpha = clamp(Math.exp(-depth / 20), 0.1, 0.75);
		const dotSize = clamp((focal * (node.light ? 0.012 : 0.028)) / depth, 0.45, 2.2);
		ctx.fillStyle = rgba(theme.node, alpha * (node.light ? 0.6 : 1));
		ctx.fillRect(x - dotSize / 2, y - dotSize / 2, dotSize, dotSize);
		if (node.light || depth > 20) continue;
		glow(ctx, x, y, clamp((focal * 0.32) / depth, 3, 24), theme.node, alpha * 0.32);
		const cube = CORNERS.map((c) => camera.screen(camera.view(c.map((value, n) => node.p[n] + value * 0.13))));
		ctx.strokeStyle = rgba(theme.node, alpha * 0.6);
		ctx.lineWidth = 0.6;
		ctx.beginPath();
		for (const [a, b] of EDGES) {
			ctx.moveTo(cube[a][0], cube[a][1]);
			ctx.lineTo(cube[b][0], cube[b][1]);
		}
		ctx.stroke();
	}
}

function drawAxes(ctx, camera, theme, rays) {
	const { w, h, size } = camera;
	ctx.lineCap = 'round';
	for (const ray of rays) {
		const { axis, side, facing } = ray;
		const length = facing > 0 ? Math.min(80, (DISTANCE - NEAR) / facing) : 80;
		const tip = camera.screen(camera.view([0, 1, 2].map((i) => (i === axis ? side * length : 0))));
		const color = theme.axes[axis];
		const reach = Math.max(ray.end * 1.25, 1);
		const fade = ctx.createLinearGradient(w / 2, h / 2, w / 2 + ray.ux * reach, h / 2 + ray.uy * reach);
		fade.addColorStop(0, rgba(color, 0.95));
		fade.addColorStop(0.6, rgba(color, 0.62));
		fade.addColorStop(1, rgba(color, 0.2));
		ctx.strokeStyle = fade;
		for (const [width, alpha] of [
			[size * 0.014, 0.1],
			[size * 0.006, 0.2],
			[1.2, 1]
		]) {
			ctx.globalAlpha = alpha;
			ctx.lineWidth = width;
			ctx.beginPath();
			ctx.moveTo(w / 2, h / 2);
			ctx.lineTo(tip[0], tip[1]);
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
		if (facing < -0.1) glow(ctx, tip[0], tip[1], size * 0.07, color, 0.4);
	}
}

function drawCube(ctx, camera, theme) {
	const { w, h, size, zoom, toward } = camera;
	const corners = CORNERS.map((p) => camera.screen(camera.view(p)));
	glow(ctx, w / 2, h / 2, size * 0.34 * zoom, theme.edge, 0.24);
	glow(ctx, w / 2, h / 2, size * 0.2 * zoom, theme.core, 0.3);
	for (let axis = 0; axis < 3; axis++) {
		const bit = 1 << axis;
		const [b, c] = [1, 2, 4].filter((value) => value !== bit);
		for (const front of [false, true]) {
			const base = toward[axis] >= 0 === front ? bit : 0;
			const face = [base, base | b, base | b | c, base | c];
			ctx.fillStyle = rgba(front ? theme.face : theme.axes[axis], front ? 0.1 : 0.045);
			ctx.beginPath();
			face.forEach((n, i) =>
				i ? ctx.lineTo(corners[n][0], corners[n][1]) : ctx.moveTo(corners[n][0], corners[n][1])
			);
			ctx.closePath();
			ctx.fill();
		}
	}
	const visible = (i, j) => [0, 1, 2].some((n) => CORNERS[i][n] === CORNERS[j][n] && CORNERS[i][n] * toward[n] > 0);
	for (const front of [false, true]) {
		ctx.beginPath();
		for (const [a, b] of EDGES) {
			if (visible(a, b) !== front) continue;
			ctx.moveTo(corners[a][0], corners[a][1]);
			ctx.lineTo(corners[b][0], corners[b][1]);
		}
		const strength = front ? 1 : 0.38;
		for (const [width, color, alpha] of [
			[size * 0.024, theme.edge, 0.12],
			[size * 0.011, theme.edge, 0.3],
			[Math.max(2.4, size * 0.005), theme.edge, 0.95],
			[Math.max(1, size * 0.002), theme.core, 1]
		]) {
			ctx.lineWidth = width;
			ctx.strokeStyle = rgba(color, alpha * strength);
			ctx.stroke();
		}
	}
	for (const [x, y] of corners) glow(ctx, x, y, size * 0.024, theme.core, 0.85);
}

function drawGlyph(ctx, point, text, theme, hovered) {
	const { x, y, r, axis, face, depth } = point;
	const color = theme.axes[axis];
	const alpha = hovered || face ? 1 : clamp(1.2 - depth / 26, 0.62, 1);
	glow(ctx, x, y, r * (hovered ? 3 : 1.9), color, hovered ? 0.8 : 0.32 * alpha);
	if (hovered) {
		ctx.strokeStyle = rgba(color, 0.95);
		ctx.lineWidth = 1.4;
		ctx.beginPath();
		ctx.arc(x, y, r * 1.22, 0, TAU);
		ctx.stroke();
		ctx.strokeStyle = rgba(color, 0.35);
		ctx.beginPath();
		ctx.arc(x, y, r * 1.55, 0, TAU);
		ctx.stroke();
	}
	ctx.font = `600 ${(r * (face ? 1.85 : 2.05)).toFixed(1)}px "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", serif`;
	ctx.lineWidth = Math.max(1.6, r * 0.2);
	ctx.strokeStyle = rgba(theme.outline, 0.78 * alpha);
	ctx.strokeText(text, x, y);
	ctx.shadowColor = rgba(color, 0.9);
	ctx.shadowBlur = hovered ? 18 : 8;
	ctx.fillStyle = rgba(hovered ? theme.ink : color, alpha);
	ctx.fillText(text, x, y);
	ctx.shadowBlur = 0;
	ctx.shadowColor = 'rgba(0,0,0,0)';
}

export function rooms73(canvas, options = {}) {
	const { dark = true, roll = 35, tilt = 18, zoom = 1, signs = [], glyphs = [], hover = -1 } = options;
	const w = canvas.clientWidth || 0;
	const h = canvas.clientHeight || 0;
	const ctx = w > 0 && h > 0 ? canvas.getContext('2d') : null;
	if (!ctx) return Object.assign(() => -1, { points: [] });
	const dpr = finite(globalThis.devicePixelRatio, 1) || 1;
	const width = Math.round(w * dpr);
	const height = Math.round(h * dpr);
	if (canvas.width !== width) canvas.width = width;
	if (canvas.height !== height) canvas.height = height;

	const theme = dark ? THEMES.dark : THEMES.light;
	const current = [0, 1, 2].map((axis) => mod12(signs[axis]));
	const camera = makeCamera(w, h, finite(roll, 35), clamp(finite(tilt, 18), -89, 89), clamp(finite(zoom, 1), 0.6, 2));
	const { points, rays } = layout(camera, current);
	// Ask for the text form of zodiac symbols so emoji fonts do not replace the axis colours.
	const label = (sign) => {
		const text = String(glyphs[sign] ?? String.fromCodePoint(0x2648 + sign));
		return /^[\u2648-\u2653]\ufe0f?$/.test(text) ? `${text[0]}\ufe0e` : text;
	};

	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'source-over';
	ctx.shadowBlur = 0;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineJoin = 'round';
	drawSky(ctx, camera, theme);
	drawLattice(ctx, camera, theme);
	drawAxes(ctx, camera, theme, rays);
	const paint = (list) => {
		for (const point of [...list].sort((a, b) => b.depth - a.depth)) {
			drawGlyph(ctx, point, label(point.sign), theme, point.id === hover);
		}
	};
	paint(points.filter((point) => !point.face && point.depth > DISTANCE));
	drawCube(ctx, camera, theme);
	paint(points.filter((point) => !point.face && point.depth <= DISTANCE));
	paint(points.filter((point) => point.face));

	const nearest = (x, y, list) => {
		let best = null;
		let distance = Infinity;
		for (const point of list) {
			const d = Math.hypot(point.x - x, point.y - y);
			if (d < distance) [best, distance] = [point, d];
		}
		return { best, distance };
	};
	const hit = (x, y) => {
		if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > w || y > h) return -1;
		const { best, distance } = nearest(x, y, points);
		if (best && distance <= Math.max(14, best.r * 1.25)) return best.id;
		// A click on an axis between signs selects the closest sign of that axis.
		let chosen = null;
		let closest = 7;
		for (const ray of rays) {
			const dx = x - w / 2;
			const dy = y - h / 2;
			const along = dx * ray.ux + dy * ray.uy;
			const across = Math.abs(dx * ray.uy - dy * ray.ux);
			if (along >= ray.start && along <= ray.end && across < closest) [chosen, closest] = [ray, across];
		}
		return chosen
			? nearest(
					x,
					y,
					points.filter((point) => point.axis === chosen.axis)
				).best.id
			: -1;
	};
	hit.points = points.map((point) => ({ ...point }));
	return hit;
}
