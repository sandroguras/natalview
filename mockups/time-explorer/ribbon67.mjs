// ribbon67.mjs
// Strip of aspects: every unordered pair of longitudes is one point of a Mobius band.
// u = (A + B) mod 360, v = 1 - (B - A) / 180, and the seam joins (u + 360, v) to (u, -v).
const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const HALF_WIDTH = 0.49; // half the band width, with the ring radius equal to 1
const CAMERA = 5; // eye distance in ring radii
const REACH = 1.58; // safe bound for the projected band radius at any roll or tilt
const STEPS = 96; // mesh columns around the ring
const ROWS = 12; // mesh rows; multiples of 1/6 land exactly on every aspect line
const FIRST_PLANET = 45;

const SIGNS = [
	'Aries',
	'Taurus',
	'Gemini',
	'Cancer',
	'Leo',
	'Virgo',
	'Libra',
	'Scorpio',
	'Sagittarius',
	'Capricorn',
	'Aquarius',
	'Pisces'
];

const NIGHT = {
	sky: ['#17204a', '#0a1030', '#040614'],
	star: [214, 224, 255],
	low: [34, 40, 96],
	high: [142, 156, 236],
	web: [156, 176, 255],
	text: [246, 226, 178],
	halo: 'rgba(5, 8, 26, 0.8)',
	badge: '#0b1130',
	quiet: [160, 172, 216],
	gold: [255, 205, 112],
	sextile: [64, 236, 214],
	square: [255, 92, 138],
	trine: [92, 162, 255],
	opposition: [255, 122, 176],
	core: [255, 255, 255],
	coreMix: 0.45,
	glow: 1
};

const IVORY = {
	sky: ['#fffdf6', '#f7eedb', '#e6d3b1'],
	star: [160, 118, 62],
	low: [176, 132, 80],
	high: [255, 247, 228],
	web: [138, 96, 48],
	text: [92, 60, 24],
	halo: 'rgba(255, 250, 238, 0.85)',
	badge: '#fffaf0',
	quiet: [128, 108, 84],
	gold: [178, 120, 36],
	sextile: [0, 138, 126],
	square: [202, 40, 88],
	trine: [34, 92, 200],
	opposition: [214, 62, 124],
	core: [60, 30, 10],
	coreMix: 0.08,
	glow: 0.6
};

// Mesh rows (offset from the centre, in sixths) that carry a bright line.
const LINES = [
	{ row: 6, tone: 'gold', width: 1.7 },
	{ row: 4, tone: 'sextile', width: 1 },
	{ row: 3, tone: 'square', width: 1 },
	{ row: 2, tone: 'trine', width: 1 },
	{ row: 0, tone: 'opposition', width: 1.25 }
].flatMap((line) => (line.row ? [line, { ...line, row: -line.row }] : [line]));

// Places to try for a planet badge, nearest to its rim position first.
const SLOTS = [];
for (let level = 0; level < 5; level += 1) {
	for (let side = -5; side <= 5; side += 1) SLOTS.push({ level, side });
}
SLOTS.sort((a, b) => slotCost(a) - slotCost(b));

function slotCost({ level, side }) {
	return Math.abs(side) + level * 1.2 + (side < 0 ? 0.01 : 0);
}

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const rgba = (c, alpha) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${clamp(alpha, 0, 1).toFixed(3)})`;
const mix = (a, b, t) => a.map((value, i) => Math.round(value + (b[i] - value) * t));
const depthFade = (z) => 0.38 + 0.62 * clamp((z + 1.2) / 2.4, 0, 1);

/** Rotated band position: x right, y down, z towards the viewer. Any real u is valid. */
export function mobius67(u, v, roll = 0, tilt = 0) {
	const ring = (u + roll) * RAD;
	const twist = (u * RAD) / 2;
	const radius = 1 + HALF_WIDTH * v * Math.cos(twist);
	const lift = HALF_WIDTH * v * Math.sin(twist);
	// u = 0 is at the top and longitude runs anticlockwise, as on a chart wheel.
	const x = -radius * Math.sin(ring);
	const y = -radius * Math.cos(ring);
	const c = Math.cos(tilt * RAD);
	const s = Math.sin(tilt * RAD);
	return { x, y: y * c - lift * s, z: y * s + lift * c };
}

function frame(width, height) {
	const size = Math.min(width, height);
	const badge = clamp(size * 0.02, 7, 13);
	const unit = Math.max(1, (size / 2 - badge * 2 - 6) / REACH);
	return { size, badge, unit, cx: width / 2, cy: height / 2 };
}

/** CSS pixel position of a band point, with depth z and its unprojected position. */
export function project67(u, v, { width, height, roll = 0, tilt = 0 }) {
	const { cx, cy, unit } = frame(width, height);
	const p = mobius67(u, v, roll, tilt);
	const scale = (unit * CAMERA) / (CAMERA - p.z);
	return { x: cx + p.x * scale, y: cy + p.y * scale, z: p.z, p };
}

/**
 * Unwrapped start of the thread from a planet to a pair point. Interpolating straight to
 * the point keeps one planet fixed while the other longitude moves, crossing the seam cleanly.
 */
export function thread67(planet, point) {
	let best = { u: planet.u, v: planet.v };
	for (let turn = -2; turn <= 2; turn += 1) {
		const u = planet.u + turn * 360;
		if (Math.abs(u - point.u) < Math.abs(best.u - point.u) - 1e-9) {
			best = { u, v: turn % 2 ? -planet.v : planet.v };
		}
	}
	return best;
}

function pointTone(v) {
	const distance = Math.abs(v);
	const tones = [
		[0, 'opposition'],
		[1 / 3, 'trine'],
		[1 / 2, 'square'],
		[2 / 3, 'sextile'],
		[1, 'gold']
	];
	return tones.reduce((best, tone) => (Math.abs(tone[0] - distance) < Math.abs(best[0] - distance) ? tone : best))[1];
}

function drawSky(ctx, width, height, theme, dark) {
	const radius = Math.hypot(width, height) / 2;
	const sky = ctx.createRadialGradient(width / 2, height * 0.46, 0, width / 2, height / 2, radius);
	theme.sky.forEach((color, i) => sky.addColorStop([0, 0.55, 1][i], color));
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, width, height);
	// A fixed seed keeps the sky still while the band turns.
	let seed = 6727;
	const random = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	const count = Math.round(clamp((width * height) / 2400, 40, 260));
	for (let i = 0; i < count; i += 1) {
		const x = random() * width;
		const y = random() * height;
		const bright = random() ** 3;
		ctx.fillStyle = rgba(theme.star, (dark ? 0.2 : 0.06) + bright * (dark ? 0.7 : 0.16));
		ctx.beginPath();
		ctx.arc(x, y, 0.35 + bright * 1.1, 0, TAU);
		ctx.fill();
	}
}

function drawQuad(ctx, corners, theme, dark) {
	const [a, b, c, d] = corners;
	const e = { x: c.p.x - a.p.x, y: c.p.y - a.p.y, z: c.p.z - a.p.z };
	const f = { x: d.p.x - b.p.x, y: d.p.y - b.p.y, z: d.p.z - b.p.z };
	const nx = e.y * f.z - e.z * f.y;
	const ny = e.z * f.x - e.x * f.z;
	const nz = e.x * f.y - e.y * f.x;
	const length = Math.hypot(nx, ny, nz) || 1;
	// The band has one side, so light and facing ignore the sign of the normal.
	const light = Math.abs(nx * -0.42 + ny * -0.58 + nz * 0.7) / length;
	const facing = Math.abs(nz) / length;
	const near = depthFade((a.z + c.z) / 2);
	const alpha = (dark ? 0.15 : 0.26) + (1 - facing) * 0.2;
	ctx.beginPath();
	ctx.moveTo(a.x, a.y);
	ctx.lineTo(b.x, b.y);
	ctx.lineTo(c.x, c.y);
	ctx.lineTo(d.x, d.y);
	ctx.closePath();
	ctx.fillStyle = rgba(mix(theme.low, theme.high, light ** 1.5), alpha * (0.5 + near * 0.6));
	ctx.fill();
	ctx.strokeStyle = rgba(theme.web, (dark ? 0.15 : 0.13) * near);
	ctx.lineWidth = 0.5;
	ctx.stroke();
}

function drawSegment(ctx, a, b, color, width, theme) {
	const near = depthFade((a.z + b.z) / 2);
	const passes = [
		[width * 6.5, rgba(color, 0.09 * near * theme.glow)],
		[width * 2.8, rgba(color, 0.24 * near * theme.glow)],
		[width, rgba(mix(color, theme.core, theme.coreMix), 0.95 * near)]
	];
	for (const [lineWidth, style] of passes) {
		ctx.beginPath();
		ctx.moveTo(a.x, a.y);
		ctx.lineTo(b.x, b.y);
		ctx.lineWidth = lineWidth;
		ctx.strokeStyle = style;
		ctx.stroke();
	}
}

function drawBand(ctx, project, theme, dark, size) {
	const grid = [];
	for (let i = 0; i <= STEPS; i += 1) {
		const column = [];
		for (let j = 0; j <= ROWS; j += 1) {
			column.push(project((i * 360) / STEPS, (j * 2) / ROWS - 1));
		}
		grid.push(column);
	}
	const items = [];
	const weight = clamp(size / 520, 0.7, 1.35);
	for (let i = 0; i < STEPS; i += 1) {
		for (let j = 0; j < ROWS; j += 1) {
			const corners = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
			const z = corners.reduce((sum, corner) => sum + corner.z, 0) / 4;
			items.push({ z, corners });
		}
		for (const line of LINES) {
			const a = grid[i][line.row + ROWS / 2];
			const b = grid[i + 1][line.row + ROWS / 2];
			// The small bias puts a line above its own surface but below nearer folds.
			items.push({ z: (a.z + b.z) / 2 + 0.045, a, b, line });
		}
	}
	items.sort((a, b) => a.z - b.z);
	ctx.lineCap = 'butt';
	ctx.lineJoin = 'round';
	for (const item of items) {
		if (item.corners) drawQuad(ctx, item.corners, theme, dark);
		else {
			const { tone, width } = item.line;
			drawSegment(ctx, item.a, item.b, theme[tone], width * weight, theme);
		}
	}
}

function drawSigns(ctx, project, theme, size) {
	const fontSize = clamp(size * 0.019, 7.5, 14);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineJoin = 'round';
	for (let i = 0; i < 12; i += 1) {
		const side = i < 6 ? 1 : -1;
		const start = (i % 6) * 60;
		const inner = project(start, side * 0.9);
		const outer = project(start, side);
		ctx.beginPath();
		ctx.moveTo(inner.x, inner.y);
		ctx.lineTo(outer.x, outer.y);
		ctx.strokeStyle = rgba(theme.gold, 0.9 * depthFade(outer.z));
		ctx.lineWidth = 1.2;
		ctx.stroke();

		const v = side * 0.84;
		const at = project(start + 30, v);
		const before = project(start + 4, v);
		const after = project(start + 56, v);
		const left = project(start + 27, v);
		const right = project(start + 33, v);
		let angle = Math.atan2(right.y - left.y, right.x - left.x);
		if (angle > Math.PI / 2) angle -= Math.PI;
		if (angle < -Math.PI / 2) angle += Math.PI;
		ctx.save();
		ctx.translate(at.x, at.y);
		ctx.rotate(angle);
		ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
		const room = Math.hypot(after.x - before.x, after.y - before.y) * 0.9;
		const name = ctx.measureText(SIGNS[i]).width > room ? SIGNS[i].slice(0, 3) : SIGNS[i];
		ctx.globalAlpha = clamp(depthFade(at.z) + 0.15, 0, 1);
		ctx.strokeStyle = theme.halo;
		ctx.lineWidth = 3;
		ctx.strokeText(name, 0, 0);
		ctx.fillStyle = rgba(theme.text, 1);
		ctx.fillText(name, 0, 0);
		ctx.restore();
	}
}

function drawThread(ctx, project, planet, point, strength, theme) {
	const from = thread67(planet, point);
	ctx.save();
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.strokeStyle = planet.color;
	ctx.beginPath();
	for (let i = 0; i <= 48; i += 1) {
		const t = i / 48;
		const at = project(from.u + (point.u - from.u) * t, from.v + (point.v - from.v) * t);
		if (i) ctx.lineTo(at.x, at.y);
		else ctx.moveTo(at.x, at.y);
	}
	for (const [width, alpha] of [
		[7, 0.13 * theme.glow],
		[3, 0.3 * theme.glow],
		[1.2, 1]
	]) {
		ctx.lineWidth = width;
		ctx.globalAlpha = alpha * strength;
		ctx.stroke();
	}
	ctx.restore();
}

function dot(ctx, x, y, radius, style) {
	ctx.fillStyle = style;
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, TAU);
	ctx.fill();
}

function placeBadges(planets, project, badge, width, height) {
	const placed = [];
	for (const planet of planets) {
		const rim = project(planet.u, planet.v);
		const inside = project(planet.u, planet.v * 0.75);
		let dx = rim.x - inside.x;
		let dy = rim.y - inside.y;
		if (Math.hypot(dx, dy) < 0.5) {
			// The band is edge-on here, so step away from the middle of the canvas.
			dx = rim.x - width / 2;
			dy = rim.y - height / 2;
		}
		const length = Math.hypot(dx, dy);
		dx = length ? dx / length : 0;
		dy = length ? dy / length : -1;
		const gap = badge * 2.15;
		const spots = SLOTS.map(({ level, side }) => {
			const out = badge + 3 + level * gap;
			return {
				x: rim.x + dx * out - dy * side * gap,
				y: rim.y + dy * out + dx * side * gap
			};
		});
		const edge = badge + 1;
		const free = spots.find(
			(spot) =>
				spot.x >= edge &&
				spot.x <= width - edge &&
				spot.y >= edge &&
				spot.y <= height - edge &&
				placed.every((p) => Math.hypot(p.x - spot.x, p.y - spot.y) >= badge * 2.05)
		);
		const spot = free ?? {
			x: clamp(spots[0].x, edge, width - edge),
			y: clamp(spots[0].y, edge, height - edge)
		};
		placed.push({ x: spot.x, y: spot.y, rim });
	}
	return placed;
}

function drawPlanet(ctx, planet, place, badge, state, theme) {
	const { x, y, rim } = place;
	const radius = badge * (state.lit ? 1.15 : 1);
	ctx.save();
	ctx.globalAlpha = state.muted ? 0.5 : 1;
	ctx.strokeStyle = planet.color;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(rim.x, rim.y);
	ctx.lineTo(x, y);
	ctx.stroke();
	dot(ctx, rim.x, rim.y, state.lit ? 3.6 : 2.4, planet.color);
	if (state.lit) {
		ctx.globalAlpha = 0.13 * theme.glow;
		dot(ctx, x, y, radius * 2, planet.color);
		ctx.globalAlpha = 0.28 * theme.glow;
		dot(ctx, x, y, radius * 1.45, planet.color);
		ctx.globalAlpha = 1;
	}
	dot(ctx, x, y, radius, theme.badge);
	ctx.lineWidth = state.lit ? 2.2 : 1.1;
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, TAU);
	ctx.stroke();
	ctx.fillStyle = planet.color;
	ctx.font = `600 ${radius * 1.35}px system-ui, sans-serif`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	// The variation selector asks for a text glyph instead of an emoji.
	const glyph = String(planet.glyph);
	ctx.fillText(glyph.length === 1 ? `${glyph}\uFE0E` : glyph, x, y);
	ctx.restore();
}

export function ribbon67(canvas, options) {
	const { dark = true, roll = 0, tilt = 0, points = [], planets = [], showAll = false } = options;
	const selected = Number.isInteger(options.selected) ? options.selected : -1;
	const hover = Number.isInteger(options.hover) ? options.hover : -1;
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

	const theme = dark ? NIGHT : IVORY;
	const view = { width, height, roll, tilt };
	const project = (u, v) => project67(u, v, view);
	const { size, badge } = frame(width, height);
	const targets = [];

	drawSky(ctx, width, height, theme, dark);
	drawBand(ctx, project, theme, dark, size);
	drawSigns(ctx, project, theme, size);

	const lit = new Set();
	const pairs = new Set([selected, hover].filter((i) => i >= 0 && i < FIRST_PLANET && points[i]));
	for (const index of pairs) {
		const point = points[index];
		for (const planetIndex of [point.a, point.b]) {
			if (!planets[planetIndex]) continue;
			lit.add(planetIndex);
			const strength = index === selected ? 1 : 0.6;
			drawThread(ctx, project, planets[planetIndex], point, strength, theme);
		}
	}
	for (const index of [selected, hover]) if (index >= FIRST_PLANET) lit.add(index - FIRST_PLANET);
	const spotlight = [selected, hover].find((index) => index >= FIRST_PLANET) ?? -1;
	const star = spotlight - FIRST_PLANET;

	const base = clamp(size * 0.0068, 2.4, 5);
	const visible = points
		.map((point, index) => ({ point, index, chosen: index === selected || index === hover }))
		.filter(({ point, chosen }) => point.active || showAll || chosen)
		.map((entry) => ({ ...entry, at: project(entry.point.u, entry.point.v) }))
		.sort((a, b) => Number(a.chosen) - Number(b.chosen) || a.at.z - b.at.z);

	for (const { point, index, chosen, at } of visible) {
		const linked = spotlight >= 0 && (point.a === star || point.b === star);
		const color = point.active || chosen ? theme[pointTone(point.v)] : theme.quiet;
		let alpha = depthFade(at.z) * (point.active ? 1 : 0.42);
		let radius = base * (point.active ? 1 : 0.65);
		if (chosen) {
			alpha = 1;
			radius = base * 1.6;
		} else if (linked) {
			alpha = point.active ? 1 : 0.75;
			radius *= 1.35;
		} else if (spotlight >= 0) {
			alpha *= 0.3;
		} else if (pairs.size) {
			alpha *= 0.65;
		}
		if (point.active || chosen || linked) {
			dot(ctx, at.x, at.y, radius * 3.2, rgba(color, 0.13 * alpha * theme.glow));
			dot(ctx, at.x, at.y, radius * 1.9, rgba(color, 0.3 * alpha * theme.glow));
		}
		dot(ctx, at.x, at.y, radius, rgba(color, alpha));
		dot(ctx, at.x, at.y, radius * 0.45, rgba(mix(color, [255, 255, 255], 0.75), alpha));
		if (chosen) {
			ctx.strokeStyle = rgba(theme.text, index === selected ? 1 : 0.6);
			ctx.lineWidth = 1.4;
			ctx.beginPath();
			ctx.arc(at.x, at.y, radius + 4, 0, TAU);
			ctx.stroke();
		}
		targets.push({ x: at.x, y: at.y, z: at.z, reach: Math.max(11, radius + 7), index });
	}

	const places = placeBadges(planets, project, badge, width, height);
	const order = planets.map((_, i) => i).sort((a, b) => Number(lit.has(a)) - Number(lit.has(b)));
	for (const i of order) {
		const { x, y, rim } = places[i];
		const state = { lit: lit.has(i), muted: lit.size > 0 && !lit.has(i) };
		drawPlanet(ctx, planets[i], places[i], badge, state, theme);
		const index = FIRST_PLANET + i;
		targets.push({ x, y, z: rim.z, reach: badge + 5, index });
		targets.push({ x: rim.x, y: rim.y, z: rim.z, reach: 9, index });
	}

	return function hit(x, y) {
		let found = -1;
		let best = Infinity;
		let front = -Infinity;
		for (const target of targets) {
			const score = Math.hypot(x - target.x, y - target.y) / target.reach;
			if (!(score <= 1)) continue;
			const tied = Math.abs(score - best) <= 1e-6;
			if (tied ? target.z > front : score < best) {
				found = target.index;
				best = score;
				front = target.z;
			}
		}
		return found;
	};
}
