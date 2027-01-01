// magnet58.mjs
// Orthographic Earth with a dipole field family and one highlighted field line.
// World axes: x = Greenwich, y = 90 east, z = north. Lengths are in Earth radii.

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const HIT_RADIUS = 16;
const SHELLS = [1.35, 1.8, 2.5, 3.6, 5.4];
const MERIDIANS = 12;

const DARK = {
	sky: ['#040713', '#0a1130', '#17112f'],
	haze: [214, 170, 84],
	hazeAlpha: 0.15,
	star: [226, 232, 255],
	starGold: [255, 216, 140],
	starAlpha: 0.85,
	air: [112, 126, 255],
	airAlpha: 0.6,
	globe: ['#5f78f2', '#3b41b8', '#211f72', '#0d0f38'],
	grid: [186, 198, 255],
	gridAlpha: 0.17,
	coast: [255, 255, 255],
	limb: [5, 6, 28],
	limbAlpha: 0.6,
	fieldInner: [
		[206, 170, 255],
		[150, 186, 255]
	],
	fieldOuter: [
		[190, 124, 255],
		[104, 132, 255]
	],
	fieldAlpha: 0.8,
	gold: [255, 205, 96],
	pink: [255, 104, 190],
	core: [255, 250, 232],
	text: '#fff4d8',
	halo: 'rgba(5,8,26,.85)',
	blend: 'lighter'
};

const LIGHT = {
	sky: ['#fffaf0', '#f6ecd9', '#e6d3b3'],
	haze: [176, 122, 58],
	hazeAlpha: 0.2,
	star: [150, 112, 66],
	starGold: [184, 128, 48],
	starAlpha: 0.4,
	air: [108, 98, 224],
	airAlpha: 0.42,
	globe: ['#92a6ff', '#646ee0', '#4540aa', '#2c2772'],
	grid: [232, 234, 255],
	gridAlpha: 0.24,
	coast: [255, 255, 255],
	limb: [32, 24, 88],
	limbAlpha: 0.42,
	fieldInner: [
		[232, 214, 255],
		[206, 220, 255]
	],
	fieldOuter: [
		[126, 66, 196],
		[74, 84, 196]
	],
	fieldAlpha: 0.72,
	gold: [222, 146, 28],
	pink: [214, 48, 134],
	core: [255, 250, 236],
	text: '#4a2f16',
	halo: 'rgba(255,250,238,.9)',
	blend: 'source-over'
};

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const rgba = (c, alpha) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(alpha, 0, 1).toFixed(3)})`;
const mix = (a, b, t) => a.map((value, i) => Math.round(value + (b[i] - value) * t));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function unit(v, fallback = [0, 0, 1]) {
	const length = Array.isArray(v) ? Math.hypot(v[0], v[1], v[2]) : 0;
	return length > 1e-9 && Number.isFinite(length) ? v.map((n) => n / length) : fallback;
}

function surface(lon, lat) {
	const c = Math.cos(lat * RAD);
	return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
}

const GRATICULE = (() => {
	const lines = [];
	for (let lon = -180; lon < 180; lon += 15) {
		const end = lon % 90 === 0 ? 90 : 75;
		const line = [];
		for (let lat = -end; lat <= end; lat += 3) line.push(surface(lon, lat));
		lines.push(line);
	}
	for (let lat = -75; lat <= 75; lat += 15) {
		if (lat === 0) continue;
		const line = [];
		for (let lon = -180; lon <= 180; lon += 3) line.push(surface(lon, lat));
		lines.push(line);
	}
	return lines;
})();

const EQUATOR = Array.from({ length: 121 }, (_, i) => surface(i * 3 - 180, 0));

const STARS = (() => {
	let seed = 58;
	const random = () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	return Array.from({ length: 340 }, () => ({
		x: random(),
		y: random(),
		size: 0.3 + random() ** 4 * 1.25,
		alpha: 0.25 + random() * 0.75,
		gold: random() > 0.8
	}));
})();

const coastCache = new WeakMap();
function coastVectors(land) {
	if (!Array.isArray(land)) return [];
	let lines = coastCache.get(land);
	if (!lines) {
		lines = land.map((line) => line.map(([lon, lat]) => surface(lon, lat)));
		coastCache.set(land, lines);
	}
	return lines;
}

let fieldCache = { key: '', shells: [] };
function dipoleShells(axis) {
	const key = axis.join(',');
	if (fieldCache.key === key) return fieldCache.shells;
	const u = unit(cross(Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], axis));
	const v = cross(axis, u);
	const shells = SHELLS.map((L, shell) => {
		const start = Math.asin(Math.sqrt(1 / L));
		return Array.from({ length: MERIDIANS }, (_, m) => {
			const phi = ((m + (shell % 2) / 2) / MERIDIANS) * TAU;
			const cu = Math.cos(phi);
			const cv = Math.sin(phi);
			return Array.from({ length: 81 }, (_, i) => {
				const theta = start + (Math.PI - 2 * start) * (i / 80);
				const s = Math.sin(theta);
				const r = L * s * s;
				const c = Math.cos(theta);
				return [0, 1, 2].map((k) => r * (c * axis[k] + s * (cu * u[k] + cv * v[k])));
			});
		});
	});
	fieldCache = { key, shells };
	return shells;
}

function makeView(width, height, roll, tilt, zoom) {
	const lon = (Number.isFinite(roll) ? roll : 0) * RAD;
	const lat = clamp(Number.isFinite(tilt) ? tilt : 0, -85, 85) * RAD;
	const cl = Math.cos(lon);
	const sl = Math.sin(lon);
	const ct = Math.cos(lat);
	const st = Math.sin(lat);
	const scale = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
	const R = Math.max(1, 0.225 * Math.min(width, height) * scale);
	const cx = width / 2;
	const cy = height / 2;
	const project = (p) => ({
		x: cx + R * (p[1] * cl - p[0] * sl),
		y: cy - R * (p[2] * ct - st * (p[0] * cl + p[1] * sl)),
		z: ct * (p[0] * cl + p[1] * sl) + st * p[2]
	});
	// A point is hidden only when it is behind the centre plane and inside the disc.
	const visible = (q) => q.z >= 0 || Math.hypot(q.x - cx, q.y - cy) >= R;
	return { width, height, cx, cy, R, project, visible };
}

// Adds the half of a polyline in front of (side 1) or behind (side -1) the centre plane.
// Back halves are painted before the opaque globe, which then hides them exactly.
function addLine(ctx, points, view, side) {
	let previous = null;
	let wasInside = false;
	for (const point of points) {
		const q = view.project(point);
		if (!Number.isFinite(q.x + q.y + q.z)) {
			previous = null;
			wasInside = false;
			continue;
		}
		const inside = side > 0 ? q.z >= 0 : q.z < 0;
		if (previous && inside !== wasInside) {
			const t = previous.z / (previous.z - q.z);
			const x = previous.x + (q.x - previous.x) * t;
			const y = previous.y + (q.y - previous.y) * t;
			if (inside) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		} else if (inside && !previous) {
			ctx.moveTo(q.x, q.y);
		}
		if (inside) ctx.lineTo(q.x, q.y);
		previous = q;
		wasInside = inside;
	}
}

function radial(ctx, x0, y0, r0, x1, y1, r1, stops) {
	const gradient = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
	for (const [offset, color] of stops) gradient.addColorStop(clamp(offset, 0, 1), color);
	return gradient;
}

function disc(ctx, x, y, r, fill) {
	ctx.beginPath();
	ctx.arc(x, y, r, 0, TAU);
	ctx.fillStyle = fill;
	ctx.fill();
}

function ring(ctx, x, y, r, stroke, width) {
	ctx.beginPath();
	ctx.arc(x, y, r, 0, TAU);
	ctx.strokeStyle = stroke;
	ctx.lineWidth = width;
	ctx.stroke();
}

function drawSky(ctx, view, colors) {
	const { width: w, height: h } = view;
	const sky = ctx.createLinearGradient(0, 0, w * 0.35, h);
	colors.sky.forEach((color, i) => sky.addColorStop(i / 2, color));
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);
	const span = Math.max(w, h);
	for (const [x, y, size, strength] of [
		[0.92, 0.96, 0.75, 1],
		[0.04, 0.1, 0.55, 0.5]
	]) {
		ctx.fillStyle = radial(ctx, w * x, h * y, 0, w * x, h * y, span * size, [
			[0, rgba(colors.haze, colors.hazeAlpha * strength)],
			[1, rgba(colors.haze, 0)]
		]);
		ctx.fillRect(0, 0, w, h);
	}
	const count = clamp(Math.round((w * h) / 1700), 45, STARS.length);
	for (const star of STARS.slice(0, count)) {
		const color = star.gold ? colors.starGold : colors.star;
		const x = star.x * w;
		const y = star.y * h;
		disc(ctx, x, y, star.size, rgba(color, star.alpha * colors.starAlpha));
		if (star.size > 1.1) {
			disc(
				ctx,
				x,
				y,
				star.size * 4,
				radial(ctx, x, y, 0, x, y, star.size * 4, [
					[0, rgba(color, 0.3 * colors.starAlpha)],
					[1, rgba(color, 0)]
				])
			);
		}
	}
}

function drawAtmosphere(ctx, view, colors) {
	const { cx, cy, R } = view;
	const outer = R * 1.42;
	disc(
		ctx,
		cx,
		cy,
		outer,
		radial(ctx, cx, cy, R * 0.95, cx, cy, outer, [
			[0, rgba(colors.air, colors.airAlpha)],
			[0.16, rgba(colors.air, colors.airAlpha * 0.62)],
			[0.45, rgba(colors.air, colors.airAlpha * 0.2)],
			[1, rgba(colors.air, 0)]
		])
	);
}

function drawField(ctx, view, colors, shells, side, unitSize) {
	const { cx, cy, R, width, height } = view;
	const reach = Math.max(R * 1.6, Math.hypot(width, height) / 2);
	const rim = R / reach;
	ctx.save();
	ctx.globalCompositeOperation = colors.blend;
	shells.forEach((lines, i) => {
		const t = i / (shells.length - 1);
		const inner = mix(...colors.fieldInner, t);
		const outer = mix(...colors.fieldOuter, t);
		ctx.strokeStyle = radial(ctx, cx, cy, 0, cx, cy, reach, [
			[0, rgba(inner, 0.32)],
			[rim, rgba(inner, 0.62)],
			[rim, rgba(outer, 1)],
			[rim + (1 - rim) * 0.5, rgba(outer, 0.62)],
			[1, rgba(outer, 0.06)]
		]);
		ctx.beginPath();
		for (const line of lines) addLine(ctx, line, view, side);
		const strength = colors.fieldAlpha * (side > 0 ? 1 : 0.5) * (1 - t * 0.25);
		for (const [lineWidth, alpha] of [
			[6, 0.09],
			[2.8, 0.17],
			[0.9, 0.78]
		]) {
			ctx.lineWidth = Math.max(0.6, lineWidth * unitSize);
			ctx.globalAlpha = strength * alpha;
			ctx.stroke();
		}
	});
	ctx.restore();
}

function drawGlobe(ctx, view, colors, land, unitSize) {
	const { cx, cy, R } = view;
	const [a, b, c, d] = colors.globe;
	disc(
		ctx,
		cx,
		cy,
		R,
		radial(ctx, cx - R * 0.36, cy - R * 0.42, 0, cx, cy, R, [
			[0, a],
			[0.38, b],
			[0.76, c],
			[1, d]
		])
	);

	ctx.beginPath();
	for (const line of GRATICULE) addLine(ctx, line, view, 1);
	ctx.strokeStyle = rgba(colors.grid, colors.gridAlpha);
	ctx.lineWidth = 0.55;
	ctx.stroke();
	ctx.beginPath();
	addLine(ctx, EQUATOR, view, 1);
	ctx.strokeStyle = rgba(colors.grid, colors.gridAlpha * 2);
	ctx.lineWidth = 0.75;
	ctx.stroke();

	ctx.beginPath();
	for (const line of coastVectors(land)) addLine(ctx, line, view, 1);
	ctx.strokeStyle = rgba(colors.coast, 0.13);
	ctx.lineWidth = 3.2 * unitSize;
	ctx.stroke();
	ctx.strokeStyle = rgba(colors.coast, 0.88);
	ctx.lineWidth = clamp(0.95 * unitSize, 0.65, 1.3);
	ctx.stroke();

	disc(
		ctx,
		cx,
		cy,
		R,
		radial(ctx, cx - R * 0.2, cy - R * 0.24, R * 0.3, cx, cy, R, [
			[0, rgba(colors.limb, 0)],
			[0.6, rgba(colors.limb, colors.limbAlpha * 0.22)],
			[1, rgba(colors.limb, colors.limbAlpha)]
		])
	);
	const shineX = cx - R * 0.42;
	const shineY = cy - R * 0.48;
	disc(
		ctx,
		cx,
		cy,
		R,
		radial(ctx, shineX, shineY, 0, shineX, shineY, R * 0.75, [
			[0, 'rgba(255,255,255,.17)'],
			[1, 'rgba(255,255,255,0)']
		])
	);
	ring(ctx, cx, cy, R, rgba(mix(colors.air, [255, 255, 255], 0.45), 0.75), Math.max(0.8, unitSize));
}

function trackPaint(ctx, projected, colors) {
	const a = projected[0];
	const b = projected[projected.length - 1];
	const distance = Math.hypot(b.x - a.x, b.y - a.y);
	if (!Number.isFinite(distance) || distance < 2) return rgba(mix(colors.gold, colors.pink, 0.4), 1);
	const gradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
	gradient.addColorStop(0, rgba(colors.gold, 1));
	gradient.addColorStop(0.4, rgba(mix(colors.gold, colors.pink, 0.35), 1));
	gradient.addColorStop(1, rgba(colors.pink, 1));
	return gradient;
}

function drawTrack(ctx, view, colors, track, selected, paint, side, unitSize) {
	const strength = side > 0 ? 1 : 0.62;
	ctx.save();
	ctx.lineCap = 'round';
	ctx.strokeStyle = paint;
	ctx.beginPath();
	addLine(ctx, track, view, side);
	for (const [lineWidth, alpha] of [
		[17, 0.08],
		[9, 0.16],
		[5, 0.26],
		[2.5, 1]
	]) {
		ctx.lineWidth = Math.max(1.4, lineWidth * unitSize);
		ctx.globalAlpha = alpha * strength;
		ctx.stroke();
	}
	// The travelled part carries a bright core up to the probe.
	if (selected > 0) {
		ctx.beginPath();
		addLine(ctx, track.slice(0, selected + 1), view, side);
		ctx.strokeStyle = rgba(colors.core, 0.95);
		ctx.lineWidth = Math.max(0.7, unitSize);
		ctx.globalAlpha = strength;
		ctx.stroke();
	}
	ctx.restore();
}

// Keeps distant points readable by moving them to the edge, with their direction.
function pin(view, q, margin) {
	const dx = q.x - view.cx;
	const dy = q.y - view.cy;
	const halfW = Math.max(1, view.width / 2 - margin);
	const halfH = Math.max(1, view.height / 2 - margin);
	const factor = Math.max(Math.abs(dx) / halfW, Math.abs(dy) / halfH);
	if (factor <= 1) return { x: q.x, y: q.y, off: false, angle: 0 };
	return {
		x: view.cx + dx / factor,
		y: view.cy + dy / factor,
		off: true,
		angle: Math.atan2(dy, dx)
	};
}

function chevron(ctx, spot, size, color) {
	const point = (angle, length) => [
		spot.x + Math.cos(spot.angle + angle) * length,
		spot.y + Math.sin(spot.angle + angle) * length
	];
	ctx.beginPath();
	ctx.moveTo(...point(2.4, size));
	ctx.lineTo(...point(0, size));
	ctx.lineTo(...point(-2.4, size));
	ctx.strokeStyle = color;
	ctx.lineWidth = 2;
	ctx.stroke();
}

function drawEndpoint(ctx, view, colors, q, name, color, direction, unitSize) {
	if (!Number.isFinite(q.x + q.y + q.z) || !view.visible(q)) return;
	const spot = pin(view, q, 14);
	const size = clamp(4.2 * unitSize, 3.2, 5.6);
	if (spot.off) {
		chevron(ctx, spot, size * 1.5, rgba(color, 1));
	} else {
		disc(
			ctx,
			spot.x,
			spot.y,
			size * 3.2,
			radial(ctx, spot.x, spot.y, 0, spot.x, spot.y, size * 3.2, [
				[0, rgba(color, 0.65)],
				[1, rgba(color, 0)]
			])
		);
		disc(ctx, spot.x, spot.y, size, rgba(color, 1));
		disc(ctx, spot.x, spot.y, size * 0.42, rgba(colors.core, 1));
	}

	const fontSize = clamp(13 * unitSize, 11, 15);
	const gap = size + fontSize * 0.95;
	let y = spot.y + direction * gap;
	if (y < fontSize || y > view.height - fontSize) y = spot.y - direction * gap;
	ctx.font = `600 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	const half = ctx.measureText(name).width / 2 + 6;
	const x = half * 2 < view.width ? clamp(spot.x, half, view.width - half) : view.width / 2;
	ctx.strokeStyle = colors.halo;
	ctx.lineWidth = 4;
	ctx.strokeText(name, x, y);
	ctx.fillStyle = colors.text;
	ctx.fillText(name, x, y);
}

function drawProbe(ctx, view, colors, q, unitSize) {
	if (!q || !Number.isFinite(q.x + q.y + q.z)) return;
	const spot = pin(view, q, 14);
	const size = clamp(5.4 * unitSize, 4.2, 7);
	if (!view.visible(q)) {
		// A dashed outline marks a probe that is behind the Earth.
		ctx.save();
		ctx.setLineDash([2.5, 3]);
		ring(ctx, spot.x, spot.y, size, rgba(colors.core, 0.6), 1.2);
		ctx.restore();
		return;
	}
	if (spot.off) {
		chevron(ctx, spot, size * 1.7, rgba(colors.pink, 1));
		return;
	}
	disc(
		ctx,
		spot.x,
		spot.y,
		size * 4,
		radial(ctx, spot.x, spot.y, 0, spot.x, spot.y, size * 4, [
			[0, rgba(colors.core, 0.9)],
			[0.22, rgba(colors.gold, 0.6)],
			[0.55, rgba(colors.pink, 0.2)],
			[1, rgba(colors.pink, 0)]
		])
	);
	disc(ctx, spot.x, spot.y, size, rgba(colors.pink, 1));
	disc(ctx, spot.x, spot.y, size * 0.62, rgba(colors.core, 1));
	ring(ctx, spot.x, spot.y, size * 1.75, rgba(colors.gold, 0.95), 1.2);
}

function makeHit(view, projected) {
	const shown = projected.map((q) => Number.isFinite(q.x + q.y + q.z) && view.visible(q));
	return (x, y) => {
		if (!Number.isFinite(x) || !Number.isFinite(y)) return -1;
		if (x < 0 || y < 0 || x > view.width || y > view.height) return -1;
		let best = -1;
		let bestScore = Infinity;
		const consider = (index, distance, depth) => {
			if (distance > HIT_RADIUS) return;
			const score = distance + (depth < 0 ? 0.75 : 0);
			if (score < bestScore) {
				best = index;
				bestScore = score;
			}
		};
		for (let i = 0; i < projected.length; i++) {
			if (!shown[i]) continue;
			const a = projected[i];
			consider(i, Math.hypot(x - a.x, y - a.y), a.z);
			if (!shown[i + 1]) continue;
			const b = projected[i + 1];
			const dx = b.x - a.x;
			const dy = b.y - a.y;
			const length = dx * dx + dy * dy;
			if (length < 1e-9) continue;
			const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / length, 0, 1);
			const distance = Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
			consider(t < 0.5 ? i : i + 1, distance, a.z + (b.z - a.z) * t);
		}
		return best;
	};
}

/**
 * Draws one frame and returns hit(x, y), which maps CSS pixels to a track index or -1.
 * `grid` switches the surrounding dipole family; the highlighted track is always drawn.
 */
export function magnet58(canvas, options = {}) {
	const { roll = 0, tilt = 0, dark = true, land = [], axis, zoom = 1, grid = true } = options;
	const track = Array.isArray(options.track) ? options.track : [];
	const selected = Number.isInteger(options.selected) ? options.selected : -1;
	const hover = Number.isInteger(options.hover) ? options.hover : -1;
	const width = canvas?.clientWidth || 0;
	const height = canvas?.clientHeight || 0;
	if (width <= 0 || height <= 0) return () => -1;

	const view = makeView(width, height, roll, tilt, zoom);
	const projected = track.map(view.project);
	const hit = makeHit(view, projected);
	const ctx = canvas.getContext('2d');
	if (!ctx) return hit;

	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const pixelWidth = Math.round(width * dpr);
	const pixelHeight = Math.round(height * dpr);
	if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
	if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

	const colors = dark ? DARK : LIGHT;
	const unitSize = clamp(Math.min(width, height) / 520, 0.65, 1.5);
	const shells = grid ? dipoleShells(unit(axis)) : [];
	const paint = track.length > 1 ? trackPaint(ctx, projected, colors) : null;

	ctx.save();
	ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
	ctx.clearRect(0, 0, width, height);
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';

	drawSky(ctx, view, colors);
	drawAtmosphere(ctx, view, colors);
	if (grid) drawField(ctx, view, colors, shells, -1, unitSize);
	if (paint) drawTrack(ctx, view, colors, track, selected, paint, -1, unitSize);
	drawGlobe(ctx, view, colors, land, unitSize);
	if (grid) drawField(ctx, view, colors, shells, 1, unitSize);
	if (paint) drawTrack(ctx, view, colors, track, selected, paint, 1, unitSize);

	if (track.length) {
		const first = projected[0];
		const last = projected[projected.length - 1];
		const originSide = track.length < 2 || first.y <= last.y ? -1 : 1;
		if (track.length > 1) {
			const name = Math.hypot(...track[track.length - 1]) > 1.01 ? 'Limit' : 'Conjugate';
			drawEndpoint(ctx, view, colors, last, name, colors.pink, -originSide, unitSize);
		}
		drawEndpoint(ctx, view, colors, first, 'Origin', colors.gold, originSide, unitSize);
	}

	const hovered = projected[hover];
	if (hovered && hover !== selected && Number.isFinite(hovered.x + hovered.y) && view.visible(hovered)) {
		disc(ctx, hovered.x, hovered.y, 2.6, rgba(colors.core, 1));
		ring(ctx, hovered.x, hovered.y, clamp(7 * unitSize, 5.5, 9), rgba(colors.gold, 0.95), 1.5);
	}
	drawProbe(ctx, view, colors, projected[selected], unitSize);
	ctx.restore();
	return hit;
}
