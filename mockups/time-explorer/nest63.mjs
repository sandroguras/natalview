// nest63.mjs: Kepler's nested Platonic solids on Canvas 2D.
// World axes: x, y span the ecliptic (x = longitude 0) and z points north.
// roll turns the nest about z. tilt is camera elevation: 0 edge-on, 90 from above.
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const PHI = (1 + Math.sqrt(5)) / 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const unit = (a) => mul(a, 1 / Math.hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const SIGNS = [-1, 1];
const pairs = (a, b) => SIGNS.flatMap((s) => SIGNS.map((t) => [0, s * a, t * b]));
const cycle = (list) =>
	list.flatMap(([x, y, z]) => [
		[x, y, z],
		[y, z, x],
		[z, x, y]
	]);
const CORNERS = SIGNS.flatMap((x) => SIGNS.flatMap((y) => SIGNS.map((z) => [x, y, z])));

// Derive edges and outward faces from the vertices, scaled to circumradius 1.
function build(name, raw) {
	const vertices = raw.map(unit);
	const faces = [];
	const seen = new Set();
	const n = vertices.length;
	for (let i = 0; i < n; i++)
		for (let j = i + 1; j < n; j++)
			for (let k = j + 1; k < n; k++) {
				let normal = unit(cross(sub(vertices[j], vertices[i]), sub(vertices[k], vertices[i])));
				let height = dot(normal, vertices[i]);
				if (Math.abs(height) < 1e-6) continue;
				if (height < 0) [normal, height] = [mul(normal, -1), -height];
				if (vertices.some((v) => dot(normal, v) > height + 1e-6)) continue;
				const ids = vertices.flatMap((v, id) => (dot(normal, v) > height - 1e-6 ? [id] : []));
				if (seen.has(ids.join())) continue;
				seen.add(ids.join());
				const u = unit(sub(vertices[ids[0]], mul(normal, height)));
				const w = cross(normal, u);
				const turn = (id) => Math.atan2(dot(vertices[id], w), dot(vertices[id], u));
				faces.push({ ids: ids.sort((a, b) => turn(a) - turn(b)), normal, height });
			}
	const edges = [];
	for (let a = 0; a < n; a++)
		for (let b = a + 1; b < n; b++) {
			const sides = faces.flatMap((f, i) => (f.ids.includes(a) && f.ids.includes(b) ? [i] : []));
			const length = Math.hypot(...sub(vertices[a], vertices[b]));
			if (sides.length === 2) edges.push({ a, b, faces: sides, length });
		}
	return { name, vertices, faces, edges, inradius: faces[0].height };
}

// Inner to outer; solid i sits between planets i and i + 1.
export const SOLIDS63 = [
	build(
		'octahedron',
		cycle([
			[1, 0, 0],
			[-1, 0, 0]
		])
	),
	build('icosahedron', cycle(pairs(1, PHI))),
	build('dodecahedron', [...CORNERS, ...cycle(pairs(1 / PHI, PHI))]),
	build(
		'tetrahedron',
		CORNERS.filter(([x, y, z]) => x * y * z > 0)
	),
	build('cube', CORNERS)
];

const PLANETS = [
	{ glyph: '☿', size: 0.75, light: '#f2e7d8', base: '#a8988a', deep: '#3d3532' },
	{ glyph: '♀', size: 1, light: '#fff3cf', base: '#e5c07a', deep: '#6b4a1f' },
	{ glyph: '⊕', size: 1.05, light: '#d5edff', base: '#4f8fc4', deep: '#12294a' },
	{ glyph: '♂', size: 0.85, light: '#ffcfa8', base: '#c9623a', deep: '#4a1a12' },
	{ glyph: '♃', size: 1.55, light: '#fff0d6', base: '#d3a06c', deep: '#56331f' },
	{ glyph: '♄', size: 1.3, light: '#fff2c9', base: '#dcbc7c', deep: '#5c4422' }
];
const NIGHT = {
	dark: true,
	sky: ['#1a2852', '#0b1430', '#040817'],
	gold: '#e9b956',
	pearl: '#fff6de',
	line: '#c5ad74',
	halo: '#0a122b',
	actual: '#8fd0e6',
	text: '#ffe9b5',
	sun: '#ffd573'
};
const DAY = {
	dark: false,
	sky: ['#fffaf0', '#f6ecd8', '#e6d5b4'],
	gold: '#a87530',
	pearl: '#69420f',
	line: '#8a6a3c',
	halo: '#fbf3e2',
	actual: '#2f6f86',
	text: '#5a3a14',
	sun: '#d9942b'
};
const SWING = [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180];
const LIGHT = unit([-0.45, -0.65, 0.61]);

function ink(hex, alpha) {
	const n = parseInt(hex.slice(1), 16);
	return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${clamp(alpha, 0, 1).toFixed(3)})`;
}

function random(seed) {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// Orthographic view: returns [right, down, toward the viewer].
export function view63(roll, tilt) {
	const [cr, sr] = [Math.cos(roll * RAD), Math.sin(roll * RAD)];
	const [ct, st] = [Math.cos(tilt * RAD), Math.sin(tilt * RAD)];
	return ([x, y, z]) => {
		const across = x * cr - y * sr;
		const away = x * sr + y * cr;
		return [across, -(z * ct + away * st), z * st - away * ct];
	};
}

// Pure screen layout, shared by drawing, hit testing and tests.
export function layout63(w, h, options) {
	const { roll = 0, tilt = 0, focus = -1, radii, angles, actual = null } = options;
	const chosen = focus >= 0 && focus <= 4 ? Math.floor(focus) : -1;
	const last = chosen < 0 ? 5 : chosen + 1;
	const span = Math.min(w, h);
	const margin = Math.min(Math.max(20, span * 0.085), span * 0.3);
	const reach = span / 2 - margin;
	const k = reach / Math.max(radii[last], actual ? actual[last] : 0);
	const [cx, cy] = [w / 2, h / 2];
	const view = view63(roll, tilt);
	const at = (v) => {
		const [x, y, z] = view(v);
		return [cx + x * k, cy + y * k, z * k];
	};
	const font = clamp(span * 0.034, 11, 22);
	const dot0 = clamp(span * 0.0095 + 2, 4, 10) * (chosen < 0 ? 1 : 1.6);
	const planets = PLANETS.slice(0, last + 1).map((planet, i) => {
		const a = angles[i] * RAD;
		const [x, y, z] = at([radii[i] * Math.cos(a), radii[i] * Math.sin(a), 0]);
		const below = i ? radii[i] - radii[i - 1] : radii[0];
		const above = i < last ? radii[i + 1] - radii[i] : Infinity;
		const r = Math.max(1.8, Math.min(dot0 * planet.size, Math.min(below, above) * k * 0.45));
		return { index: i, x, y, z, r, body: i === 5 ? r * 2.15 : r, lx: x, ly: y };
	});
	const placed = [];
	for (const p of planets) {
		const outward = Math.atan2(p.y - cy, p.x - cx);
		let spot = null;
		for (let step = 0; step < 6 && !spot; step++)
			for (const swing of SWING) {
				const a = outward + swing * RAD;
				const far = p.body + font * (0.75 + step * 0.62);
				const x = clamp(p.x + Math.cos(a) * far, font * 0.7, w - font * 0.7);
				const y = clamp(p.y + Math.sin(a) * far, font * 0.7, h - font * 0.7);
				const free =
					planets.every((q) => Math.hypot(x - q.x, y - q.y) >= q.body + font * 0.55) &&
					placed.every((q) => Math.hypot(x - q[0], y - q[1]) >= font * 1.02);
				if (!free) continue;
				spot = [x, y];
				break;
			}
		spot ??= [
			clamp(p.x + Math.cos(outward) * font * 3, font * 0.7, w - font * 0.7),
			clamp(p.y + Math.sin(outward) * font * 3, font * 0.7, h - font * 0.7)
		];
		[p.lx, p.ly] = spot;
		placed.push(spot);
	}
	return { w, h, cx, cy, k, span, margin, reach, view, at, font, dot0, chosen, last, planets, radii, actual };
}

function backdrop(ctx, s, t) {
	const { w, h, cx, cy, span, reach, margin } = s;
	const sky = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * 0.56);
	t.sky.forEach((color, i) => sky.addColorStop([0, 0.55, 1][i], color));
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);
	const next = random(6319);
	const count = clamp(Math.round((w * h) / 2400), 30, 340);
	for (let i = 0; i < count; i++) {
		const [x, y, m] = [next() * w, next() * h, next() ** 5];
		const color = next() > 0.6 ? t.gold : t.pearl;
		const r = t.dark ? 0.35 + m * 1.1 : 0.3 + m * 0.5;
		ctx.fillStyle = ink(color, t.dark ? 0.25 + m * 0.65 : 0.1 + m * 0.12);
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		ctx.fill();
		if (!t.dark || m < 0.5) continue;
		ctx.strokeStyle = ink(color, 0.32);
		ctx.lineWidth = 0.5;
		ctx.beginPath();
		ctx.moveTo(x - r * 4, y);
		ctx.lineTo(x + r * 4, y);
		ctx.moveTo(x, y - r * 4);
		ctx.lineTo(x, y + r * 4);
		ctx.stroke();
	}
	// Engraved outer dial and corner arcs.
	const dial = reach + margin * 0.62;
	const marks = span < 420 ? 120 : 360;
	ctx.lineWidth = 0.6;
	ctx.strokeStyle = ink(t.line, 0.42);
	ctx.beginPath();
	for (const r of [dial, dial + margin * 0.2]) {
		ctx.moveTo(cx + r, cy);
		ctx.arc(cx, cy, r, 0, TAU);
	}
	for (let i = 0; i < marks; i++) {
		const degree = (i * 360) / marks;
		const length = margin * (degree % 30 === 0 ? 0.2 : degree % 15 === 0 ? 0.14 : 0.07);
		const [c, n] = [Math.cos(degree * RAD), Math.sin(degree * RAD)];
		ctx.moveTo(cx + c * dial, cy + n * dial);
		ctx.lineTo(cx + c * (dial + length), cy + n * (dial + length));
	}
	ctx.stroke();
	ctx.strokeStyle = ink(t.line, 0.24);
	ctx.beginPath();
	[
		[0, 0],
		[w, 0],
		[w, h],
		[0, h]
	].forEach(([x, y], corner) => {
		for (const r of [0.055, 0.065, 0.1]) {
			const start = (corner * TAU) / 4;
			ctx.moveTo(x + Math.cos(start) * span * r, y + Math.sin(start) * span * r);
			ctx.arc(x, y, span * r, start, start + TAU / 4);
		}
	});
	ctx.stroke();
}

// Stroke only the near or far half of a circle spanned by u and v.
function ring(ctx, s, front, radius, u, v, lift, color, width, dash) {
	const n = clamp(Math.ceil(radius * s.k * 0.7), 36, 160);
	const point = (i) => {
		const [c, d] = [Math.cos((i / n) * TAU) * radius, Math.sin((i / n) * TAU) * radius];
		return s.at([u[0] * c + v[0] * d, u[1] * c + v[1] * d, u[2] * c + v[2] * d + lift]);
	};
	ctx.strokeStyle = color;
	ctx.lineWidth = width;
	if (dash) ctx.setLineDash(dash);
	ctx.beginPath();
	let before = point(0);
	let down = false;
	for (let i = 1; i <= n; i++) {
		const p = point(i);
		const visible = (before[2] + p[2]) / 2 >= -1e-6 === front;
		if (visible && !down) ctx.moveTo(before[0], before[1]);
		if (visible) ctx.lineTo(p[0], p[1]);
		down = visible;
		before = p;
	}
	ctx.stroke();
	if (dash) ctx.setLineDash([]);
}

const X = [1, 0, 0];
const Y = [0, 1, 0];
const Z = [0, 0, 1];

function sphere(ctx, s, t, i, front, hovered) {
	const radius = s.radii[i];
	const size = radius * s.k;
	const strong = s.chosen < 0 || i >= s.chosen ? 1 : 0.4;
	const near = front ? 1 : 0.45;
	if (!front) {
		const glass = ctx.createRadialGradient(s.cx - size * 0.25, s.cy - size * 0.3, 0, s.cx, s.cy, size);
		glass.addColorStop(0, ink(t.gold, 0));
		glass.addColorStop(0.72, ink(t.gold, 0.018 * strong));
		glass.addColorStop(1, ink(t.gold, 0.1 * strong));
		ctx.fillStyle = glass;
		ctx.strokeStyle = ink(t.line, 0.4 * strong);
		ctx.lineWidth = 0.7;
		ctx.beginPath();
		ctx.arc(s.cx, s.cy, size, 0, TAU);
		ctx.fill();
		ctx.stroke();
	}
	if (size > 24) {
		const color = ink(t.line, 0.17 * strong * near);
		for (const lat of [-60, -30, 30, 60])
			ring(ctx, s, front, radius * Math.cos(lat * RAD), X, Y, radius * Math.sin(lat * RAD), color, 0.5);
		for (const lon of [0, 45, 90, 135])
			ring(ctx, s, front, radius, [Math.cos(lon * RAD), Math.sin(lon * RAD), 0], Z, 0, color, 0.5);
	}
	const bright = hovered ? 1 : 0.72 * strong;
	ring(ctx, s, front, radius, X, Y, 0, ink(t.gold, 0.14 * bright * near), hovered ? 7 : 4);
	ring(ctx, s, front, radius, X, Y, 0, ink(hovered ? t.pearl : t.gold, bright * near), hovered ? 1.6 : 1);
	const ticks = size < 22 ? 0 : size < 90 ? 36 : size < 200 ? 72 : 180;
	ctx.strokeStyle = ink(t.line, 0.75 * bright * near);
	ctx.lineWidth = 0.6;
	ctx.beginPath();
	for (let n = 0; n < ticks; n++) {
		const degree = (n * 360) / ticks;
		const outer = radius + (degree % 30 === 0 ? 6 : degree % 10 === 0 ? 4 : 2.2) / s.k;
		const [c, d] = [Math.cos(degree * RAD), Math.sin(degree * RAD)];
		const a = s.at([radius * c, radius * d, 0]);
		if (a[2] >= -1e-6 !== front) continue;
		const b = s.at([outer * c, outer * d, 0]);
		ctx.moveTo(a[0], a[1]);
		ctx.lineTo(b[0], b[1]);
	}
	ctx.stroke();
	if (s.actual) ring(ctx, s, front, s.actual[i], X, Y, 0, ink(t.actual, front ? 0.95 : 0.55), 1.3, [5, 4]);
}

function solid(ctx, s, t, i, front) {
	const shape = SOLIDS63[i];
	const radius = s.radii[i + 1];
	const size = radius * s.k;
	const strong = s.chosen < 0 || i === s.chosen ? 1 : 0.32;
	const scale = clamp(size / 170, 0.3, 1.35);
	const points = shape.vertices.map((v) => s.at(mul(v, radius)));
	const normals = shape.faces.map((f) => s.view(f.normal));
	const facing = normals.map((n) => n[2] > 1e-6);
	shape.faces.forEach((face, f) => {
		if (facing[f] !== front) return;
		const lit = 0.5 + 0.5 * dot(normals[f], LIGHT);
		const [a, b] = [points[face.ids[0]], points[face.ids[Math.floor(face.ids.length / 2)]]];
		const pane = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
		pane.addColorStop(0, ink(t.gold, (0.03 + 0.11 * lit) * strong));
		pane.addColorStop(1, ink(t.gold, 0.02 * strong));
		ctx.fillStyle = pane;
		ctx.beginPath();
		face.ids.forEach((id, n) => ctx[n ? 'lineTo' : 'moveTo'](points[id][0], points[id][1]));
		ctx.closePath();
		ctx.fill();
	});
	const edges = shape.edges.filter((e) => e.faces.some((f) => facing[f]) === front);
	const metal = ctx.createLinearGradient(s.cx - size, s.cy - size, s.cx + size, s.cy + size);
	const alpha = (front ? 1 : 0.42) * strong;
	[t.gold, t.pearl, t.gold, t.pearl, t.gold].forEach((c, n) => metal.addColorStop(n / 4, ink(c, alpha)));
	ctx.save();
	if (t.dark) ctx.globalCompositeOperation = 'lighter';
	ctx.beginPath();
	for (const { a, b } of edges) {
		ctx.moveTo(points[a][0], points[a][1]);
		ctx.lineTo(points[b][0], points[b][1]);
	}
	for (const [width, glow] of [
		[11, 0.05],
		[6, 0.1],
		[3.2, 0.2]
	]) {
		ctx.strokeStyle = ink(t.gold, glow * alpha);
		ctx.lineWidth = width * scale;
		ctx.stroke();
	}
	ctx.strokeStyle = metal;
	ctx.lineWidth = Math.max(0.6, (front ? 1.7 : 1) * scale);
	ctx.stroke();
	ctx.restore();
	const ends = new Set(edges.flatMap((e) => [e.a, e.b]));
	for (const id of ends) {
		const [x, y] = points[id];
		const r = Math.max(0.9, 2.7 * scale);
		const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
		glow.addColorStop(0, ink(t.gold, 0.55 * alpha));
		glow.addColorStop(1, ink(t.gold, 0));
		ctx.fillStyle = glow;
		ctx.beginPath();
		ctx.arc(x, y, r * 3.4, 0, TAU);
		ctx.fill();
		ctx.fillStyle = ink('#fff8e6', alpha);
		ctx.strokeStyle = ink(t.gold, alpha);
		ctx.lineWidth = Math.max(0.5, 0.9 * scale);
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		ctx.fill();
		ctx.stroke();
	}
	if (i !== s.chosen || !front) return;
	// Face centers are where an ideal inner sphere touches the solid.
	ctx.strokeStyle = ink(t.pearl, 0.7);
	ctx.lineWidth = 0.8;
	ctx.beginPath();
	shape.faces.forEach((face, f) => {
		if (!facing[f]) return;
		const [x, y] = s.at(mul(face.normal, face.height * radius));
		ctx.moveTo(x + 2.6, y);
		ctx.arc(x, y, 2.6, 0, TAU);
	});
	ctx.stroke();
}

function sun(ctx, s, t) {
	const r = Math.max(1.5, Math.min(s.dot0 * 1.5, s.radii[0] * s.k * 0.38));
	const glow = ctx.createRadialGradient(s.cx, s.cy, 0, s.cx, s.cy, r * 5);
	glow.addColorStop(0, ink(t.sun, 0.8));
	glow.addColorStop(0.3, ink(t.sun, 0.25));
	glow.addColorStop(1, ink(t.sun, 0));
	ctx.fillStyle = glow;
	ctx.beginPath();
	ctx.arc(s.cx, s.cy, r * 5, 0, TAU);
	ctx.fill();
	ctx.strokeStyle = ink(t.sun, 0.75);
	ctx.lineWidth = Math.max(0.5, r * 0.09);
	ctx.beginPath();
	for (let i = 0; i < 24; i++) {
		const [c, d] = [Math.cos((i / 24) * TAU), Math.sin((i / 24) * TAU)];
		const end = r * (i % 2 ? 1.55 : 2.05);
		ctx.moveTo(s.cx + c * r * 1.2, s.cy + d * r * 1.2);
		ctx.lineTo(s.cx + c * end, s.cy + d * end);
	}
	ctx.stroke();
	const disc = ctx.createRadialGradient(s.cx - r * 0.3, s.cy - r * 0.3, 0, s.cx, s.cy, r);
	disc.addColorStop(0, '#fffbe9');
	disc.addColorStop(1, t.sun);
	ctx.fillStyle = disc;
	ctx.beginPath();
	ctx.arc(s.cx, s.cy, r, 0, TAU);
	ctx.fill();
}

function saturnRing(ctx, p, front) {
	const start = front ? 0 : Math.PI;
	for (const [size, width, color] of [
		[1.45, 0.2, '#a88650'],
		[1.75, 0.27, '#f0d79c'],
		[2.03, 0.12, '#c4a266']
	]) {
		ctx.strokeStyle = ink(color, front ? 0.95 : 0.7);
		ctx.lineWidth = Math.max(0.5, p.r * width);
		ctx.beginPath();
		ctx.ellipse(p.x, p.y, p.r * size, p.r * size * 0.32, -0.32, start, start + Math.PI);
		ctx.stroke();
	}
}

function planet(ctx, s, t, p, hovered) {
	const { x, y, r, index } = p;
	const color = PLANETS[index];
	const halo = p.body * (hovered ? 3 : 2);
	const glow = ctx.createRadialGradient(x, y, 0, x, y, halo);
	glow.addColorStop(0, ink(color.base, hovered ? 0.7 : 0.4));
	glow.addColorStop(1, ink(color.base, 0));
	ctx.fillStyle = glow;
	ctx.beginPath();
	ctx.arc(x, y, halo, 0, TAU);
	ctx.fill();
	if (index === 5) saturnRing(ctx, p, false);
	ctx.save();
	ctx.beginPath();
	ctx.arc(x, y, r, 0, TAU);
	ctx.clip();
	ctx.fillStyle = color.base;
	ctx.fillRect(x - r, y - r, r * 2, r * 2);
	if (index >= 4)
		for (const [offset, height, alpha] of [
			[-0.62, 0.16, 0.3],
			[-0.24, 0.2, 0.5],
			[0.2, 0.14, 0.4],
			[0.55, 0.2, 0.3]
		]) {
			ctx.fillStyle = ink(color.deep, alpha * (index === 4 ? 1 : 0.55));
			ctx.fillRect(x - r, y + (offset - height / 2) * r, r * 2, height * r);
		}
	const spots = [
		[],
		[],
		[
			[-0.35, -0.3, 0.4, '#77a765'],
			[0.3, 0.25, 0.34, '#8cab62'],
			[0, -0.95, 0.35, '#f5fbff']
		],
		[
			[0.25, 0.2, 0.36, '#8a3b25'],
			[0, -0.95, 0.3, '#fff2e6']
		],
		[[0.35, 0.3, 0.17, '#b4472d']],
		[]
	][index];
	for (const [dx, dy, size, fill] of spots) {
		ctx.fillStyle = ink(fill, 0.8);
		ctx.beginPath();
		ctx.ellipse(x + dx * r, y + dy * r, size * r, size * r * 0.65, 0.3, 0, TAU);
		ctx.fill();
	}
	// The lit side turns toward the Sun at the center.
	const away = Math.hypot(s.cx - x, s.cy - y, p.z) || 1;
	const [hx, hy] = [x + ((s.cx - x) / away) * r * 0.55, y + ((s.cy - y) / away) * r * 0.55];
	const shade = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 1.65);
	shade.addColorStop(0, ink(color.light, 0.85));
	shade.addColorStop(0.35, ink(color.light, 0.12));
	shade.addColorStop(0.65, ink(color.deep, 0.3));
	shade.addColorStop(1, ink(color.deep, 0.95));
	ctx.fillStyle = shade;
	ctx.fillRect(x - r, y - r, r * 2, r * 2);
	ctx.restore();
	ctx.strokeStyle = ink(t.dark ? color.light : color.deep, 0.65);
	ctx.lineWidth = 0.6;
	ctx.beginPath();
	ctx.arc(x, y, r, 0, TAU);
	ctx.stroke();
	if (index === 5) saturnRing(ctx, p, true);
	if (!hovered) return;
	ctx.strokeStyle = t.pearl;
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	ctx.arc(x, y, p.body + 4, 0, TAU);
	ctx.stroke();
}

function glyph(ctx, s, t, p, hovered) {
	const gap = Math.hypot(p.lx - p.x, p.ly - p.y);
	if (gap > p.body + s.font) {
		const [dx, dy] = [(p.lx - p.x) / gap, (p.ly - p.y) / gap];
		ctx.strokeStyle = ink(t.text, 0.5);
		ctx.lineWidth = 0.6;
		ctx.beginPath();
		ctx.moveTo(p.x + dx * (p.body + 1), p.y + dy * (p.body + 1));
		ctx.lineTo(p.lx - dx * s.font * 0.55, p.ly - dy * s.font * 0.55);
		ctx.stroke();
	}
	ctx.font = `${hovered ? 700 : 500} ${s.font.toFixed(1)}px "Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",serif`;
	const text = `${PLANETS[p.index].glyph}\uFE0E`;
	ctx.strokeStyle = ink(t.halo, 0.9);
	ctx.lineWidth = 3.5;
	ctx.strokeText(text, p.lx, p.ly);
	ctx.fillStyle = hovered ? t.pearl : t.text;
	ctx.fillText(text, p.lx, p.ly);
}

export function nest63(canvas, options) {
	const { dark = true, hover = -1 } = options;
	const [w, h] = [canvas.clientWidth, canvas.clientHeight];
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w > 0 && h > 0)) return () => -1;
	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const [bw, bh] = [Math.round(w * dpr), Math.round(h * dpr)];
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	const s = layout63(w, h, options);
	const t = dark ? NIGHT : DAY;
	ctx.save();
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	backdrop(ctx, s, t);
	const layer = (i, front) => {
		sphere(ctx, s, t, i, front, hover === i);
		const p = s.planets[i];
		if (p.z >= -1e-6 === front) planet(ctx, s, t, p, hover === i);
	};
	// Far halves run outside in, then the Sun, then near halves inside out.
	for (let i = s.last; i >= 0; i--) {
		if (i < s.last) solid(ctx, s, t, i, false);
		layer(i, false);
	}
	sun(ctx, s, t);
	for (let i = 0; i <= s.last; i++) {
		layer(i, true);
		if (i < s.last) solid(ctx, s, t, i, true);
	}
	for (const p of s.planets) glyph(ctx, s, t, p, hover === p.index);
	ctx.restore();

	const nearest = [...s.planets].sort((a, b) => b.z - a.z);
	return function hit(x, y) {
		let found = -1;
		let best = Infinity;
		for (const p of nearest) {
			const body = Math.hypot(x - p.x, y - p.y);
			const label = Math.hypot(x - p.lx, y - p.ly);
			const distance = Math.min(
				body <= Math.max(22, p.body + 4) ? body : Infinity,
				label <= s.font * 0.8 ? label : Infinity
			);
			if (distance < best - 1e-6) [found, best] = [p.index, distance];
		}
		return found;
	};
}
