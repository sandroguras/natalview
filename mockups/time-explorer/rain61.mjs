// rain61.mjs
const TAU = Math.PI * 2;
const DEPTH = 2.8;
const HEIGHT = 1.25;
const SLAB = 0.06;
const CAMERA = 6.4;
const EARTH = 4.54;
const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

const DARK = {
	sky: ['#03050f', '#0a1030', '#0e0a26'],
	ink: [230, 230, 248],
	mute: [156, 165, 208],
	gold: [255, 205, 112],
	violet: [176, 138, 255],
	star: [248, 243, 255],
	core: [255, 255, 255],
	mint: [110, 255, 222],
	rose: [255, 120, 162],
	near: [30, 46, 108],
	far: [10, 16, 48],
	side: [16, 24, 66],
	halo: [5, 8, 24],
	pill: [9, 18, 42]
};
const LIGHT = {
	sky: ['#fffaf0', '#f8eedb', '#eedfc3'],
	ink: [62, 45, 26],
	mute: [122, 96, 62],
	gold: [168, 110, 26],
	violet: [122, 84, 200],
	star: [92, 50, 176],
	core: [255, 250, 255],
	mint: [0, 128, 116],
	rose: [194, 48, 96],
	near: [255, 251, 241],
	far: [226, 205, 166],
	side: [206, 178, 128],
	halo: [253, 246, 232],
	pill: [255, 252, 244]
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const finite = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1).toFixed(3)})`;
const wrapHour = (hour) => ((hour % 24) + 24) % 24;

function niceStep(span, target) {
	const raw = Math.max(span, 1e-6) / target;
	const power = 10 ** Math.floor(Math.log10(raw));
	const unit = raw / power;
	return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
}

function ticks(lo, hi, step) {
	const out = [];
	for (let i = Math.ceil(lo / step - 1e-6); i * step <= hi + step * 1e-6; i++) out.push(i * step);
	return out;
}

const decimals = (step) => (step >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(step) - 1e-9)));

function random(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Pure geometry shared by drawing, hit testing and tests. Positions are CSS pixels. */
export function scene61(w, h, options = {}) {
	const source = Array.isArray(options.events) ? options.events : [];
	const usable = source
		.map((event, index) => ({ event, index }))
		.filter(
			({ event: e }) =>
				e &&
				[e.age, e.hour, e.lookback === null ? 0 : e.lookback].every(Number.isFinite) &&
				e.age >= 0 &&
				e.lookback >= 0
		);
	const oldest = usable.reduce((m, { event }) => Math.max(m, event.age), 0);
	const age = options.age > 0 && Number.isFinite(options.age) ? options.age : oldest || 1;
	const valid = usable.filter(({ event }) => event.age <= age + 1e-9);
	const now = Number.isFinite(options.phase) ? age * clamp(options.phase, 0, 1) : null;

	let a0 = 0;
	let a1 = age;
	if (options.focus && valid.length) {
		const ages = valid.map(({ event }) => event.age);
		const lo = ages.reduce((a, b) => Math.min(a, b));
		const hi = ages.reduce((a, b) => Math.max(a, b));
		const pad = Math.max((hi - lo) * 0.08, Math.min(0.1, age * 0.1));
		a0 = Math.max(0, lo - pad);
		a1 = Math.min(age, hi + pad);
	}

	const maxLookback = valid.reduce((m, { event }) => Math.max(m, event.lookback), 0) || 5;
	const gyrStep = niceStep(maxLookback * 1.05, h < 300 ? 4 : 6);
	const hmax = Math.ceil((maxLookback * 1.05) / gyrStep) * gyrStep;

	const plot = { l: w < 360 ? 38 : 54, r: w < 360 ? 34 : 50, t: 34, b: 44 };
	const pw = Math.max(20, w - plot.l - plot.r);
	const ph = Math.max(20, h - plot.t - plot.b);
	const W = clamp(pw / ph, 0.75, 2.2);
	const roll = (finite(options.roll, 8) * Math.PI) / 180;
	const tilt = (clamp(finite(options.tilt, 33), 12, 74) * Math.PI) / 180;
	const [cr, sr, ct, st] = [Math.cos(roll), Math.sin(roll), Math.cos(tilt), Math.sin(tilt)];

	const raw = (x, y, z) => {
		const dz = z - DEPTH / 2;
		const dy = y - HEIGHT / 2;
		const rx = x * cr - dz * sr;
		const rz = x * sr + dz * cr;
		const d = CAMERA + rz * ct - dy * st;
		const s = CAMERA / d;
		return { x: rx * s, y: -(dy * ct + rz * st) * s, s, d };
	};

	const base = [
		[-W, 0],
		[W, 0],
		[W, DEPTH],
		[-W, DEPTH]
	];
	const box = base.flatMap(([x, z]) => [raw(x, -SLAB, z), raw(x, HEIGHT, z)]);
	const xs = box.map((p) => p.x);
	const ys = box.map((p) => p.y);
	const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
	const scale = Math.min(pw / (x1 - x0), ph / (y1 - y0));
	const ox = plot.l + pw / 2 - ((x0 + x1) / 2) * scale;
	const oy = plot.t + ph / 2 - ((y0 + y1) / 2) * scale;
	const project = (x, y, z) => {
		const p = raw(x, y, z);
		return { x: ox + p.x * scale, y: oy + p.y * scale, s: p.s, d: p.d };
	};

	const hourX = (hour) => (hour / 12 - 1) * W;
	const ageZ = (value) => ((value - a0) / Math.max(a1 - a0, 1e-9)) * DEPTH;
	const stars = valid
		.filter(({ event }) => now === null || event.age <= now + 1e-9)
		.map(({ event, index }) => {
			const x = hourX(wrapHour(event.hour));
			const y = ((event.lookback ?? 0) / hmax) * HEIGHT;
			const z = ageZ(event.age);
			return { event, index, x, y, z, top: project(x, y, z), foot: project(x, 0, z) };
		});
	const newest =
		now === null || !stars.length ? -1 : stars.reduce((a, b) => (b.event.age >= a.event.age ? b : a)).index;

	return { w, h, W, age, a0, a1, now, hmax, gyrStep, base, project, hourX, ageZ, stars, newest };
}

function hitTester(scene) {
	const nearest = (limit, distance) => {
		let best = -1;
		let bestDistance = limit;
		let bestDepth = Infinity;
		for (const star of scene.stars) {
			const d = distance(star);
			if (d < bestDistance - 1e-6 || (d <= bestDistance + 1e-6 && star.top.d < bestDepth)) {
				best = star.index;
				bestDistance = d;
				bestDepth = star.top.d;
			}
		}
		return best;
	};
	return (x, y) => {
		if (!Number.isFinite(x) || !Number.isFinite(y)) return -1;
		const star = nearest(16, ({ top }) => Math.hypot(top.x - x, top.y - y));
		if (star >= 0) return star;
		const foot = nearest(11, (s) => Math.hypot(s.foot.x - x, s.foot.y - y));
		if (foot >= 0) return foot;
		return nearest(5, ({ top, foot: f }) => {
			const dx = f.x - top.x;
			const dy = f.y - top.y;
			const t = clamp(((x - top.x) * dx + (y - top.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
			return Math.hypot(top.x + dx * t - x, top.y + dy * t - y);
		});
	};
}

export function rain61(canvas, options = {}) {
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w >= 2) || !(h >= 2)) return () => -1;
	const dpr = clamp(finite(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(w * dpr);
	const bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.clearRect(0, 0, w, h);

	const dark = options.dark !== false;
	const c = dark ? DARK : LIGHT;
	const scene = scene61(w, h, options);
	const { W, a0, a1, now, hmax, gyrStep, base, project, hourX, ageZ, stars, newest } = scene;
	const small = w < 360;
	const boxes = [];

	const trace = (points, close = false) => {
		ctx.beginPath();
		points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
		if (close) ctx.closePath();
	};
	const line = (points, color, width = 1, close = false) => {
		trace(points, close);
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
	};
	const fill = (points, style) => {
		trace(points, true);
		ctx.fillStyle = style;
		ctx.fill();
	};
	const linear = (a, b, stops) => {
		const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
		stops.forEach(([at, color]) => g.addColorStop(at, color));
		return g;
	};
	const glow = (x, y, r, color, alpha) => {
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, rgba(color, alpha));
		g.addColorStop(0.35, rgba(color, alpha * 0.35));
		g.addColorStop(1, rgba(color, 0));
		ctx.save();
		if (dark) ctx.globalCompositeOperation = 'lighter';
		ctx.fillStyle = g;
		ctx.fillRect(x - r, y - r, r * 2, r * 2);
		ctx.restore();
	};
	const dot = (x, y, r, color) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		ctx.fillStyle = color;
		ctx.fill();
	};
	const floorRing = (x, z, r, color, width) => {
		const points = [];
		for (let i = 0; i < 28; i++) {
			const a = (i / 28) * TAU;
			points.push(project(x + Math.cos(a) * r, 0, z + Math.sin(a) * r));
		}
		line(points, color, width, true);
	};
	const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
	const label = (text, x, y, { align = 'center', color = c.mute, size = 10, weight = 500 } = {}) => {
		ctx.font = `${weight} ${size}px ${FONT}`;
		const tw = ctx.measureText(text).width;
		const left = clamp(align === 'right' ? x - tw : align === 'left' ? x : x - tw / 2, 4, Math.max(4, w - tw - 4));
		const cy = clamp(y, size / 2 + 3, h - size / 2 - 3);
		const box = { x: left - 3, y: cy - size / 2 - 2, w: tw + 6, h: size + 4 };
		if (tw > w - 8 || boxes.some((b) => overlaps(b, box))) return false;
		boxes.push(box);
		ctx.textAlign = 'left';
		ctx.textBaseline = 'middle';
		ctx.lineJoin = 'round';
		ctx.lineWidth = 3;
		ctx.strokeStyle = rgba(c.halo, 0.8);
		ctx.strokeText(text, left, cy);
		ctx.fillStyle = rgba(color, 0.96);
		ctx.fillText(text, left, cy);
		return true;
	};

	// Sky, nebulae and deterministic stars.
	ctx.fillStyle = linear(
		{ x: 0, y: 0 },
		{ x: 0, y: h },
		c.sky.map((color, i) => [i / 2, color])
	);
	ctx.fillRect(0, 0, w, h);
	glow(w * 0.76, h * 0.16, Math.max(w, h) * 0.5, c.violet, dark ? 0.16 : 0.09);
	glow(w * 0.2, h * 0.42, Math.max(w, h) * 0.42, dark ? [50, 110, 210] : c.gold, dark ? 0.13 : 0.1);
	const rng = random(610061);
	const count = Math.round(clamp((w * h) / 1900, 40, 280));
	for (let i = 0; i < count; i++) {
		const [x, y, m] = [rng() * w, rng() * h, rng()];
		const tint = rng() > 0.8 ? c.gold : dark ? c.star : c.mute;
		dot(x, y, 0.3 + m ** 5 * 1.1, rgba(tint, (0.12 + m * 0.5) * (dark ? 1 : 0.4)));
	}

	// Glass slab.
	const floor = base.map(([x, z]) => project(x, 0, z));
	const under = base.map(([x, z]) => project(x, -SLAB, z));
	const centre = project(0, 0, DEPTH / 2);
	glow(centre.x, centre.y, w * 0.55, dark ? [54, 82, 200] : c.gold, dark ? 0.2 : 0.13);
	floor.forEach((p, i) => {
		const j = (i + 1) % 4;
		fill([p, floor[j], under[j], under[i]], rgba(c.side, 0.92));
		line([under[i], under[j]], rgba(c.gold, 0.38), 0.7);
	});
	const front = project(0, 0, 0);
	const back = project(0, 0, DEPTH);
	fill(
		floor,
		linear(front, back, [
			[0, rgba(c.near, 0.95)],
			[0.55, rgba(c.far, 0.93)],
			[1, rgba(c.far, 0.86)]
		])
	);
	fill(
		floor,
		linear(floor[0], floor[2], [
			[0, rgba(c.core, 0)],
			[0.42, rgba(c.core, 0)],
			[0.5, rgba(c.core, dark ? 0.07 : 0.4)],
			[0.6, rgba(c.core, 0)],
			[1, rgba(c.core, 0)]
		])
	);

	// Calendar grid.
	for (let hour = 1; hour < 24; hour++) {
		if (hour % 3 && small) continue;
		const x = hourX(hour);
		const alpha = hour % 6 === 0 ? 0.32 : hour % 3 === 0 ? 0.17 : 0.07;
		line([project(x, 0, 0), project(x, 0, DEPTH)], rgba(c.mute, alpha), hour % 6 ? 0.6 : 0.9);
	}
	const ageStep = niceStep(a1 - a0, small ? 5 : 8);
	for (const value of ticks(a0, a1, ageStep / 5)) {
		const z = ageZ(value);
		const major = Math.abs(value / ageStep - Math.round(value / ageStep)) < 1e-5;
		line(
			[project(-W, 0, z), project(W, 0, z)],
			rgba(major ? c.gold : c.mute, major ? 0.3 : 0.075),
			major ? 0.8 : 0.5
		);
	}
	line(floor, rgba(c.gold, 0.16), 5, true);
	line(floor, rgba(c.gold, 0.92), 1.1, true);

	// Height scale on the leftmost corner, continued along the far wall.
	const axis = floor.reduce((best, p, i) => (p.x < floor[best].x ? i : best), 0);
	const edgeDepth = (i) => floor[i].d + floor[(i + 1) % 4].d;
	const farEdge = [0, 1, 2, 3].reduce((best, i) => (edgeDepth(i) > edgeDepth(best) ? i : best), 0);
	const farEnd = (farEdge + 1) % 4;
	let wall;
	if (axis === farEdge) wall = [axis, farEnd];
	else if (axis === farEnd) wall = [axis, farEdge];
	else wall = (axis + 1) % 4 === farEdge ? [axis, farEdge, farEnd] : [axis, farEnd, farEdge];
	const atHeight = (gyr) => wall.map((i) => project(base[i][0], (gyr / hmax) * HEIGHT, base[i][1]));
	const gyrTicks = ticks(0, hmax, gyrStep);
	for (const gyr of gyrTicks.slice(1)) line(atHeight(gyr), rgba(c.mute, 0.13), 0.6);
	const [ax, az] = base[axis];
	const axisTop = project(ax, HEIGHT, az);
	line(
		[floor[axis], axisTop],
		linear(floor[axis], axisTop, [
			[0, rgba(c.gold, 0.9)],
			[1, rgba(c.violet, 0.75)]
		]),
		1
	);
	label(small ? 'Gyr' : 'Gyr ago', axisTop.x, axisTop.y - 15, { color: c.ink, weight: 600 });
	for (const gyr of gyrTicks) {
		const p = project(ax, (gyr / hmax) * HEIGHT, az);
		line([{ x: p.x - 4, y: p.y }, p], rgba(c.gold, 0.8), 0.9);
		label(gyr.toFixed(decimals(gyrStep)), p.x - 8, p.y, { align: 'right' });
	}
	if (hmax >= EARTH && Math.abs(floor[axis].y - axisTop.y) > 85) {
		const p = project(ax, (EARTH / hmax) * HEIGHT, az);
		ctx.save();
		ctx.setLineDash([2, 4]);
		line(atHeight(EARTH), rgba(c.mint, 0.42), 0.8);
		ctx.restore();
		dot(p.x, p.y, 2, rgba(c.mint, 0.9));
		label(small ? 'Earth 4.54' : 'Earth formed 4.54', p.x + 8, p.y - 8, { align: 'left', color: c.mint, size: 9 });
	}

	// Time of day on the nearest edge, years of age on the right-hand edge.
	const nearFront = front.d <= back.d;
	const hourZ = nearFront ? -0.13 : DEPTH + 0.13;
	for (const hour of [0, 24, 12, 6, 18]) {
		const p = project(hourX(hour), -SLAB, hourZ);
		label(String(hour).padStart(2, '0'), p.x, p.y + 5);
	}
	const hourTitle = project(0, -SLAB, nearFront ? -0.3 : DEPTH + 0.3);
	label(small ? 'UTC' : 'time of day, UTC', hourTitle.x, Math.min(h - 9, hourTitle.y + 11), { size: 9 });
	const rightSide = project(W, 0, DEPTH / 2).x >= project(-W, 0, DEPTH / 2).x ? 1 : -1;
	const ageLabel = (value, digits, color) => {
		const p = project(rightSide * (W + 0.07), 0, ageZ(value));
		label(`${value.toFixed(digits)} y`, p.x + 3, p.y, { align: 'left', color });
	};
	ageLabel(a1, 1, c.ink);
	ageLabel(a0, a0 === 0 ? 0 : 1, c.ink);
	for (const value of ticks(a0, a1, ageStep)) ageLabel(value, decimals(ageStep), c.mute);

	// Gold age scan.
	if (now !== null && now >= a0 && now <= a1) {
		const z = ageZ(now);
		const tail = Math.max(0, z - 0.34);
		const [l, r] = [project(-W, 0, z), project(W, 0, z)];
		fill(
			[l, r, project(W, 0, tail), project(-W, 0, tail)],
			linear(project(0, 0, z), project(0, 0, tail - 0.001), [
				[0, rgba(c.gold, 0.26)],
				[1, rgba(c.gold, 0)]
			])
		);
		fill(
			[l, r, project(W, 0.2, z), project(-W, 0.2, z)],
			linear(project(0, 0, z), project(0, 0.2, z), [
				[0, rgba(c.gold, 0.2)],
				[1, rgba(c.gold, 0)]
			])
		);
		line([l, r], rgba(c.gold, 0.2), 7);
		line([l, r], rgba(c.gold, 1), 1.5);
		const end = l.x < r.x ? l : r;
		label(`age ${now.toFixed(1)}`, end.x + 8, end.y - 9, { align: 'left', color: c.gold, weight: 650 });
	}

	// Recorded events: every floor mark first, then stars from back to front.
	const isPicked = (star) => star.index === options.selected || star.index === options.hover;
	const density = clamp(1.15 - stars.length / 700, 0.68, 1.1) * (small ? 0.82 : 1);
	const ordered = [...stars].sort((a, b) => Number(isPicked(a)) - Number(isPicked(b)) || b.top.d - a.top.d);
	const anyPicked = stars.some(isPicked);
	const nearness = (p) => clamp((CAMERA + 1.8 - p.d) / 3.6, 0, 1);
	for (const star of ordered) {
		const picked = isPicked(star);
		const fresh = now === null ? 0 : Math.exp(-(now - star.event.age) / Math.max((a1 - a0) * 0.035, 1e-6));
		const { x, z, foot } = star;
		const fade = 0.5 + nearness(foot) * 0.5;
		if (picked) {
			for (let i = 1; i <= 4; i++) floorRing(x, z, i * 0.065, rgba(c.mint, 0.95 - i * 0.19), 1.5 - i * 0.2);
			glow(foot.x, foot.y, 24, c.mint, 0.5);
		} else if (ordered.length < 100 || fresh > 0.2) {
			floorRing(x, z, 0.03 + fresh * 0.02, rgba(c.gold, 0.36 * fade + fresh * 0.4), 0.7);
			floorRing(x, z, 0.062 + (1 - fresh) * fresh * 0.4, rgba(c.gold, 0.15 * fade + fresh * 0.3), 0.6);
		}
		glow(foot.x, foot.y, (6 + fresh * 9) * foot.s, c.gold, 0.6 * fade);
		dot(foot.x, foot.y, 1.25 * foot.s * density, rgba(picked ? c.mint : c.gold, 0.98));
	}

	const diamond = (x, y, r, color) => {
		const points = [];
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * TAU - Math.PI / 2;
			const reach = i % 2 ? r * 0.36 : i % 4 ? r : r * 1.55;
			points.push({ x: x + Math.cos(a) * reach, y: y + Math.sin(a) * reach });
		}
		fill(points, color);
	};
	for (const star of ordered) {
		if (star.event.lookback === null) continue;
		const { top, foot } = star;
		const picked = isPicked(star);
		const latest = star.index === newest;
		const color = picked ? c.mint : latest ? c.gold : c.violet;
		const fade = (0.55 + nearness(top) * 0.45) * (anyPicked && !picked && !latest ? 0.72 : 1);
		const r = (picked ? 6 : latest ? 5.2 : 3.7 * density) * top.s;
		const trail = picked || latest ? fade : fade * clamp(90 / ordered.length, 0.18, 1);
		line(
			[top, foot],
			linear(top, foot, [
				[0, rgba(color, 0.85 * trail)],
				[0.55, rgba(color, (picked ? 0.6 : 0.25) * trail)],
				[1, rgba(picked ? c.mint : c.gold, 0.5 * trail)]
			]),
			picked ? 1.5 : 0.75
		);
		glow(top.x, top.y, r * (picked ? 6 : 4.2), color, (dark ? 0.62 : 0.34) * fade);
		diamond(top.x, top.y, r, rgba(picked || latest ? color : c.star, fade));
		dot(top.x, top.y, r * 0.27, rgba(c.core, 0.95 * fade));
		if (picked || latest) {
			for (let i = 0; i < (picked ? 3 : 2); i++) {
				ctx.beginPath();
				ctx.arc(top.x, top.y, r * 1.9 + i * 5, 0, TAU);
				ctx.strokeStyle = rgba(color, 0.75 - i * 0.24);
				ctx.lineWidth = 1.1 - i * 0.2;
				ctx.stroke();
			}
		}
	}

	// Birth beacon. In focus mode the front edge can be later than birth, so the label says so.
	if (Number.isFinite(options.birthHour)) {
		const x = hourX(wrapHour(options.birthHour));
		const foot = project(x, 0, 0);
		const top = project(x, HEIGHT * 0.3, 0);
		const strength = a0 > 0 ? 0.6 : 1;
		for (let i = 1; i <= 3; i++) floorRing(x, 0, i * 0.055, rgba(c.rose, (0.85 - i * 0.2) * strength), 1);
		const beam = linear(foot, top, [
			[0, rgba(c.rose, 0.95 * strength)],
			[1, rgba(c.rose, 0)]
		]);
		line([foot, top], beam, 1.8);
		ctx.save();
		ctx.globalAlpha = 0.22;
		line([foot, top], beam, 9);
		ctx.restore();
		glow(foot.x, foot.y, 26, c.rose, 0.75 * strength);
		dot(foot.x, foot.y, 3, rgba(c.rose, 1));
		dot(foot.x, foot.y, 1.2, rgba(c.core, 1));
		label(a0 > 0 ? `Birth, ${a0.toFixed(1)} y earlier` : 'Birth', top.x, top.y - 5, { color: c.rose, weight: 650 });
	}

	// Name pills stay above every other layer.
	const pills = [];
	const pill = (star, color) => {
		const { event, top } = star;
		const size = small ? 11 : 12;
		let name = String(event.name ?? 'Event');
		ctx.font = `650 ${size}px ${FONT}`;
		const room = Math.max(20, w - 34);
		if (ctx.measureText(name).width > room) {
			while (name.length > 1 && ctx.measureText(`${name}…`).width > room) name = name.slice(0, -1);
			name += '…';
		}
		const nameWidth = ctx.measureText(name).width;
		const detail = `${event.lookback === null ? 'No redshift' : event.lookback.toFixed(2) + ' Gyr'} · age ${event.age.toFixed(1)}`;
		ctx.font = `500 9.5px ${FONT}`;
		const detailWidth = ctx.measureText(detail).width;
		const two = detailWidth <= room;
		const pw = Math.max(nameWidth, two ? detailWidth : 0) + 22;
		const ph = two ? 36 : 24;
		const place = (x, y) => ({
			x: clamp(x, 5, Math.max(5, w - pw - 5)),
			y: clamp(y, 5, Math.max(5, h - ph - 5)),
			w: pw,
			h: ph
		});
		const options4 = [
			place(top.x - pw / 2, top.y - ph - 23),
			place(top.x + 24, top.y - ph / 2),
			place(top.x - pw - 24, top.y - ph / 2),
			place(top.x - pw / 2, top.y + 23)
		];
		const target = { x: top.x - 9, y: top.y - 9, w: 18, h: 18 };
		const box = options4.find((b) => !overlaps(b, target) && !pills.some((p) => overlaps(p, b))) ?? options4[0];
		pills.push(box);
		const radius = Math.min(12, ph / 2);
		const [right, bottom] = [box.x + pw, box.y + ph];
		glow(box.x + pw / 2, box.y + ph / 2, pw * 0.62, color, dark ? 0.2 : 0.12);
		ctx.beginPath();
		ctx.moveTo(box.x + radius, box.y);
		ctx.arcTo(right, box.y, right, bottom, radius);
		ctx.arcTo(right, bottom, box.x, bottom, radius);
		ctx.arcTo(box.x, bottom, box.x, box.y, radius);
		ctx.arcTo(box.x, box.y, right, box.y, radius);
		ctx.closePath();
		ctx.fillStyle = rgba(c.pill, 0.94);
		ctx.fill();
		ctx.strokeStyle = rgba(color, 0.85);
		ctx.lineWidth = 1;
		ctx.stroke();
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = `650 ${size}px ${FONT}`;
		ctx.fillStyle = rgba(color, 1);
		ctx.fillText(name, box.x + pw / 2, box.y + (two ? 13 : ph / 2));
		if (two) {
			ctx.font = `500 9.5px ${FONT}`;
			ctx.fillStyle = rgba(c.ink, 0.85);
			ctx.fillText(detail, box.x + pw / 2, box.y + 26);
		}
	};
	for (const index of new Set([options.hover, options.selected, newest])) {
		const star = stars.find((s) => s.index === index);
		if (star) pill(star, isPicked(star) ? c.mint : c.gold);
	}

	return hitTester(scene);
}
