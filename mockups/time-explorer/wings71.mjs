// wings71.mjs
const TAU = Math.PI * 2;
const SPAN = 11;
const HISTORY = 1000;
const FONT = 'ui-sans-serif, system-ui, sans-serif';
const scenes = new WeakMap();

const DARK = {
	sky: ['#10204a', '#070e24', '#02040d'],
	disk: ['#efb344', '#cf8a22', '#a35f12', '#552705'],
	grain: [
		'rgba(255,238,178,.62)',
		'rgba(255,203,96,.5)',
		'rgba(255,176,58,.42)',
		'rgba(110,50,4,.4)',
		'rgba(68,27,2,.36)'
	],
	points: ['rgba(214,158,62,.36)', 'rgba(232,178,78,.52)', 'rgba(250,205,110,.74)', 'rgba(255,238,184,.96)'],
	glow: '255,177,66',
	jet: '255,211,128',
	rim: '#ffe2a0',
	glint: '#fff6d8',
	grid: 'rgba(48,20,2,.6)',
	axis: 'rgba(222,190,126,.2)',
	text: 'rgba(236,212,164,.72)',
	umbra: '#120702',
	penumbra: '#5d2c0a',
	filament: 'rgba(232,154,58,.5)',
	selected: '#ffffff',
	hover: '#9fd4ff',
	box: 'rgba(5,11,28,.92)',
	ink: '#fff3d6'
};
const LIGHT = {
	sky: ['#fffbf2', '#f6ebd6', '#e6d4b4'],
	disk: ['#e6b962', '#c98f38', '#9c6420', '#5e3410'],
	grain: [
		'rgba(255,244,208,.66)',
		'rgba(255,220,144,.5)',
		'rgba(232,170,76,.45)',
		'rgba(100,52,12,.36)',
		'rgba(66,32,6,.34)'
	],
	points: ['rgba(160,106,42,.34)', 'rgba(142,88,30,.5)', 'rgba(116,66,18,.7)', 'rgba(78,40,8,.92)'],
	glow: '190,126,46',
	jet: '136,82,26',
	rim: '#7d4814',
	glint: '#a7681f',
	grid: 'rgba(58,28,6,.58)',
	axis: 'rgba(104,66,24,.22)',
	text: 'rgba(84,52,20,.86)',
	umbra: '#1b0b03',
	penumbra: '#6b3710',
	filament: 'rgba(238,176,88,.5)',
	selected: '#2b1504',
	hover: '#0c5a94',
	box: 'rgba(255,251,241,.95)',
	ink: '#3b1f08'
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function random(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function hash(text) {
	let h = 2166136261;
	for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
	return h >>> 0;
}

function layout(W, H) {
	const cx = W / 2;
	const cy = H / 2;
	const R = Math.min(W * 0.3, H * 0.46);
	const pad = W < 420 ? 5 : 16;
	const gap = Math.max(8, W * 0.012);
	return {
		W,
		H,
		cx,
		cy,
		R,
		pad,
		wing: Math.max(1, cx - R - gap - pad),
		left: cx - R - gap,
		right: cx + R + gap,
		half: Math.max(8, Math.min(R * 0.86, H / 2 - 18))
	};
}

function projectHistory(history, L) {
	const px = new Float32Array(history.length).fill(NaN);
	const py = new Float32Array(history.length).fill(NaN);
	let latMax = 45;
	for (const p of history) {
		if (p && Math.abs(p.dt) <= SPAN && Math.abs(p.lat) <= 90) {
			latMax = Math.max(latMax, Math.abs(p.lat));
		}
	}
	for (let i = 0; i < history.length; i++) {
		const p = history[i];
		if (!p || !(Math.abs(p.dt) <= SPAN) || !(Math.abs(p.lat) <= 90)) continue;
		px[i] = (p.dt < 0 ? L.left : L.right) + (p.dt / SPAN) * L.wing;
		py[i] = L.cy - (p.lat / latMax) * L.half;
	}
	return { px, py, latMax };
}

function paintSky(c, L, P, dark) {
	const { W, H, cx, cy } = L;
	const sky = c.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(cx, cy));
	P.sky.forEach((color, i) => sky.addColorStop(i / 2, color));
	c.fillStyle = sky;
	c.fillRect(0, 0, W, H);
	const rnd = random(7101);
	const count = Math.min(900, Math.round((W * H) / (dark ? 620 : 1500)));
	const tones = dark
		? ['rgba(180,202,255,.36)', 'rgba(255,240,208,.6)', 'rgba(255,255,255,.92)']
		: ['rgba(140,94,40,.12)', 'rgba(140,94,40,.18)', 'rgba(140,94,40,.26)'];
	tones.forEach((tone, k) => {
		c.fillStyle = tone;
		const share = Math.round(count * [0.7, 0.24, 0.06][k]);
		const size = 0.6 + k * 0.4;
		for (let i = 0; i < share; i++) c.fillRect(rnd() * W, rnd() * H, size, size);
	});
}

function paintCorona(c, L, P, dark) {
	const { cx, cy, R } = L;
	const rnd = random(7102);
	c.save();
	if (dark) c.globalCompositeOperation = 'lighter';
	const glow = c.createRadialGradient(cx, cy, R * 0.94, cx, cy, R * 1.6);
	glow.addColorStop(0, `rgba(${P.glow},${dark ? 0.5 : 0.34})`);
	glow.addColorStop(0.2, `rgba(${P.glow},.17)`);
	glow.addColorStop(1, `rgba(${P.glow},0)`);
	c.fillStyle = glow;
	c.beginPath();
	c.arc(cx, cy, R * 1.6, 0, TAU);
	c.fill();

	const fade = c.createRadialGradient(cx, cy, R, cx, cy, R * 1.42);
	fade.addColorStop(0, `rgba(${P.jet},.62)`);
	fade.addColorStop(0.3, `rgba(${P.jet},.24)`);
	fade.addColorStop(1, `rgba(${P.jet},0)`);
	c.strokeStyle = fade;
	for (let band = 0; band < 3; band++) {
		c.lineWidth = 0.35 + band * 0.25;
		c.beginPath();
		for (let i = 0; i < 260; i++) {
			const a = rnd() * TAU;
			const streamer = 0.5 + 0.5 * Math.sin(a * 5 + 1.3) * Math.sin(a * 3 - 0.7);
			const reach = R * (1.025 + rnd() * rnd() * (0.12 + streamer * 0.32));
			const bend = (rnd() - 0.5) * 0.1;
			const mid = (R + reach) / 2;
			c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
			c.quadraticCurveTo(
				cx + Math.cos(a + bend * 0.2) * mid,
				cy + Math.sin(a + bend * 0.2) * mid,
				cx + Math.cos(a + bend) * reach,
				cy + Math.sin(a + bend) * reach
			);
		}
		c.stroke();
	}

	c.lineWidth = 0.7;
	c.beginPath();
	for (let i = 0; i < 8; i++) {
		const a = rnd() * TAU;
		const width = 0.035 + rnd() * 0.06;
		const height = 1.07 + rnd() * 0.13;
		for (let k = 0; k < 4; k++) {
			const w = width * (1 - k * 0.17);
			const h = R * (height - k * 0.022);
			c.moveTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R);
			c.bezierCurveTo(
				cx + Math.cos(a - w * 1.3) * h,
				cy + Math.sin(a - w * 1.3) * h,
				cx + Math.cos(a + w * 1.3) * h,
				cy + Math.sin(a + w * 1.3) * h,
				cx + Math.cos(a + w) * R,
				cy + Math.sin(a + w) * R
			);
		}
	}
	c.stroke();
	c.restore();
}

function paintDisk(c, L, P) {
	const { cx, cy, R } = L;
	const rnd = random(7103);
	const body = c.createRadialGradient(cx, cy, 0, cx, cy, R);
	[0, 0.55, 0.86, 1].forEach((stop, i) => body.addColorStop(stop, P.disk[i]));
	c.fillStyle = body;
	c.beginPath();
	c.arc(cx, cy, R, 0, TAU);
	c.fill();

	const count = Math.round(clamp(R * R * 0.13, 2600, 10000));
	P.grain.forEach((tone, k) => {
		c.fillStyle = tone;
		for (let i = 0; i < count / P.grain.length; i++) {
			const a = rnd() * TAU;
			const d = Math.sqrt(rnd()) * (R - 1.5);
			const s = 0.45 + rnd() * (k < 3 ? 0.9 : 1.2);
			c.fillRect(cx + Math.cos(a) * d - s / 2, cy + Math.sin(a) * d - s / 2, s, s);
		}
	});

	// Short bright threads suggest faculae towards the limb.
	c.strokeStyle = P.grain[1];
	c.lineWidth = 0.5;
	c.beginPath();
	for (let i = 0; i < 150; i++) {
		const a = rnd() * TAU;
		const d = R * (0.68 + rnd() * 0.28);
		const turn = 0.012 + rnd() * 0.03;
		c.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
		c.lineTo(cx + Math.cos(a + turn) * d * 0.99, cy + Math.sin(a + turn) * d * 0.99);
	}
	c.stroke();

	c.strokeStyle = P.rim;
	c.lineWidth = 0.9;
	c.beginPath();
	c.arc(cx, cy, R, 0, TAU);
	c.stroke();
	c.strokeStyle = P.glint;
	c.lineWidth = 0.65;
	c.beginPath();
	for (let i = 0; i < 18; i++) {
		const a = rnd() * TAU;
		const x = cx + Math.cos(a) * R;
		const y = cy + Math.sin(a) * R;
		const s = R * (0.012 + rnd() * 0.03);
		c.moveTo(x - s, y);
		c.lineTo(x + s, y);
		c.moveTo(x, y - s);
		c.lineTo(x, y + s);
	}
	c.stroke();
}

function paintGrid(c, L, P, b0) {
	const rad = Math.PI / 180;
	const sinB = Math.sin(b0 * rad);
	const cosB = Math.cos(b0 * rad);
	const trace = (count, at) => {
		let open = false;
		for (let i = 0; i <= count; i++) {
			const [lat, lon] = at(i / count);
			const f = lat * rad;
			const l = lon * rad;
			const depth = Math.sin(f) * sinB + Math.cos(f) * Math.cos(l) * cosB;
			if (depth < -1e-9) {
				open = false;
				continue;
			}
			const x = L.cx + L.R * Math.cos(f) * Math.sin(l);
			const y = L.cy - L.R * (Math.sin(f) * cosB - Math.cos(f) * Math.cos(l) * sinB);
			if (open) c.lineTo(x, y);
			else c.moveTo(x, y);
			open = true;
		}
	};
	c.save();
	c.strokeStyle = P.grid;
	c.lineWidth = 0.75;
	c.setLineDash([3, 4]);
	c.beginPath();
	for (let lat = -60; lat <= 60; lat += 20) trace(90, (t) => [lat, -180 + t * 360]);
	for (let lon = -180; lon < 180; lon += 30) trace(60, (t) => [-90 + t * 180, lon]);
	c.stroke();
	c.setLineDash([]);
	c.restore();
}

function paintWings(c, L, P, history, view, year) {
	const { cy, wing, left, right, half, W, pad } = L;
	const ticks = view.latMax > 60 ? [-60, -30, 0, 30, 60] : [-30, 0, 30];
	c.strokeStyle = P.axis;
	c.lineWidth = 0.7;
	c.beginPath();
	for (const lat of ticks) {
		const y = cy - (lat / view.latMax) * half;
		c.moveTo(left - wing, y);
		c.lineTo(left, y);
		c.moveTo(right, y);
		c.lineTo(right + wing, y);
	}
	c.stroke();

	const buckets = [[], [], [], []];
	for (let i = 0; i < history.length; i++) {
		if (Number.isNaN(view.px[i])) continue;
		const area = history[i].area;
		buckets[area >= 600 ? 3 : area >= 200 ? 2 : area >= 50 ? 1 : 0].push(i);
	}
	const base = W < 420 ? 0.8 : 1.1;
	buckets.forEach((bucket, k) => {
		const s = base + k * 0.45;
		c.fillStyle = P.points[k];
		for (const i of bucket) c.fillRect(view.px[i] - s / 2, view.py[i] - s / 2, s, s);
	});

	c.font = `${W < 420 ? 8 : 10}px ${FONT}`;
	c.fillStyle = P.text;
	c.textBaseline = 'alphabetic';
	const text = (label, x, y, align) => {
		c.textAlign = align;
		c.fillText(label, x, y);
	};
	for (const lat of ticks) {
		const y = cy - (lat / view.latMax) * half - 2;
		const label = `${lat > 0 ? '+' : lat < 0 ? '−' : ''}${Math.abs(lat)}°`;
		text(label, pad, y, 'left');
		text(label, W - pad, y, 'right');
	}
	if (!Number.isFinite(year)) return;
	const base2 = cy + half + 12;
	text(String(year - SPAN), pad, base2, 'left');
	text(String(year + SPAN), W - pad, base2, 'right');
	if (wing > 76) {
		text(String(year), left, base2, 'right');
		text(String(year), right, base2, 'left');
	}
}

function paintSpot(c, spot, P) {
	const { x, y, r } = spot;
	c.fillStyle = P.penumbra;
	c.beginPath();
	c.arc(x, y, r, 0, TAU);
	c.fill();
	const rnd = random(hash(spot.id));
	if (r > 4) {
		c.strokeStyle = P.filament;
		c.lineWidth = Math.min(0.9, r * 0.05);
		c.beginPath();
		const count = Math.round(clamp(r * 3, 18, 110));
		for (let i = 0; i < count; i++) {
			const a = ((i + rnd() * 0.7) / count) * TAU;
			const inner = r * (0.48 + rnd() * 0.12);
			const outer = r * (0.82 + rnd() * 0.16);
			c.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
			c.lineTo(x + Math.cos(a + 0.05) * outer, y + Math.sin(a + 0.05) * outer);
		}
		c.stroke();
	}
	c.fillStyle = P.umbra;
	c.beginPath();
	if (r > 4) {
		const phase = rnd() * TAU;
		for (let i = 0; i <= 28; i++) {
			const a = (i / 28) * TAU;
			const d = r * (0.47 + 0.05 * Math.sin(a * 3 + phase) + 0.035 * Math.sin(a * 7 - phase));
			if (i) c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
			else c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
		}
	} else {
		c.arc(x, y, r * 0.6, 0, TAU);
	}
	c.fill();
}

function paintLabel(c, L, P, target, color, used) {
	const { W, H } = L;
	const size = W < 420 ? 11 : 12;
	const margin = 4;
	const inset = 7;
	c.font = `600 ${size}px ${FONT}`;
	const limit = Math.max(8, W - 2 * (margin + inset));
	const lines = target.lines.map((line) => {
		if (c.measureText(line).width <= limit) return line;
		const chars = [...line];
		while (chars.length > 1 && c.measureText(`${chars.join('')}…`).width > limit) chars.pop();
		return `${chars.join('')}…`;
	});
	const w = Math.max(...lines.map((line) => c.measureText(line).width)) + inset * 2;
	const h = lines.length * (size + 3) + 8;
	const off = target.r + 16;
	const { x, y } = target;
	const sideX = x < W / 2 ? 1 : -1;
	const sideY = y < H / 2 ? 1 : -1;
	let best = null;
	for (const [sx, sy] of [
		[sideX, -sideY],
		[sideX, sideY],
		[-sideX, -sideY],
		[-sideX, sideY]
	]) {
		const bx = clamp(sx > 0 ? x + off : x - off - w, margin, Math.max(margin, W - w - margin));
		const by = clamp(sy > 0 ? y + off * 0.6 : y - off * 0.6 - h, margin, Math.max(margin, H - h - margin));
		const nx = clamp(x, bx, bx + w);
		const ny = clamp(y, by, by + h);
		let cost = Math.max(0, target.r + 4 - Math.hypot(nx - x, ny - y)) * 20;
		for (const u of used) {
			const ox = Math.min(bx + w, u.x + u.w) - Math.max(bx, u.x);
			const oy = Math.min(by + h, u.y + u.h) - Math.max(by, u.y);
			if (ox > 0 && oy > 0) cost += ox * oy;
		}
		if (!best || cost < best.cost) best = { x: bx, y: by, w, h, nx, ny, cost };
	}
	used.push(best);

	const distance = Math.hypot(best.nx - x, best.ny - y);
	c.strokeStyle = color;
	c.lineWidth = 1.1;
	if (distance > target.r + 3) {
		const k = (target.r + 3) / distance;
		c.beginPath();
		c.moveTo(x + (best.nx - x) * k, y + (best.ny - y) * k);
		c.lineTo(best.nx, best.ny);
		c.stroke();
	}
	c.fillStyle = P.box;
	c.fillRect(best.x, best.y, w, h);
	c.strokeRect(best.x, best.y, w, h);
	c.fillStyle = P.ink;
	c.textAlign = 'left';
	c.textBaseline = 'alphabetic';
	lines.forEach((line, i) => c.fillText(line, best.x + inset, best.y + 3 + (i + 1) * (size + 3)));
}

const areaText = (area) => (Number.isFinite(area) ? `${Math.round(area * 10) / 10} MSH` : '—');

/** b0 optionally tilts the grid by the heliographic latitude of the disk centre.
 *  Pass a new history array when its contents change: the static layer is cached by reference. */
export function wings71(canvas, options = {}) {
	const { dark = true, selected = -1, hover = -1, scale = 1, grid = false, year, b0 = 0 } = options;
	const groups = options.groups ?? [];
	const history = options.history ?? [];
	const W = canvas?.clientWidth || 0;
	const H = canvas?.clientHeight || 0;
	const ctx = W > 0 && H > 0 ? canvas.getContext('2d') : null;
	if (!ctx) return () => -1;

	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const width = Math.round(W * dpr);
	const height = Math.round(H * dpr);
	if (canvas.width !== width) canvas.width = width;
	if (canvas.height !== height) canvas.height = height;
	ctx.setTransform(width / W, 0, 0, height / H, 0, 0);
	ctx.clearRect(0, 0, W, H);

	const P = dark ? DARK : LIGHT;
	const L = layout(W, H);
	const key = [W, H, dpr, !!dark, !!grid, b0, year, history, history.length];
	let scene = scenes.get(canvas);
	const fresh = !scene || key.some((value, i) => !Object.is(value, scene.key[i]));
	if (fresh) scene = { key, view: projectHistory(history, L), layer: null };
	const { view } = scene;
	const paintStatic = (c) => {
		paintSky(c, L, P, dark);
		paintCorona(c, L, P, dark);
		paintDisk(c, L, P);
		if (grid) paintGrid(c, L, P, b0);
		paintWings(c, L, P, history, view, year);
	};
	if (fresh) {
		const layer = canvas.ownerDocument?.createElement?.('canvas');
		const c = layer?.getContext?.('2d');
		if (c) {
			layer.width = width;
			layer.height = height;
			c.setTransform(width / W, 0, 0, height / H, 0, 0);
			paintStatic(c);
			scene.layer = layer;
		}
		scenes.set(canvas, scene);
	}
	if (scene.layer) ctx.drawImage(scene.layer, 0, 0, W, H);
	else paintStatic(ctx);

	const spots = [];
	groups.slice(0, HISTORY).forEach((g, index) => {
		if (!g || !(Math.hypot(g.x, g.y) <= 1.02)) return;
		const area = Number.isFinite(g.area) ? Math.max(0, g.area) : 0;
		spots.push({
			index,
			id: String(g.id ?? index),
			area: g.area,
			x: L.cx + g.x * L.R,
			y: L.cy + g.y * L.R,
			r: Math.max(1.6, Math.sqrt((2 * area) / 1e6) * L.R * scale)
		});
	});
	ctx.save();
	ctx.beginPath();
	ctx.arc(L.cx, L.cy, L.R, 0, TAU);
	ctx.clip();
	for (const spot of [...spots].sort((a, b) => b.r - a.r)) paintSpot(ctx, spot, P);
	ctx.restore();

	const resolve = (value) => {
		if (typeof value === 'string') return groups.findIndex((g) => g?.id === value);
		return Number.isInteger(value) ? value : -1;
	};
	const targetOf = (code) => {
		if (code >= HISTORY) {
			const i = code - HISTORY;
			if (i >= history.length || Number.isNaN(view.px[i])) return null;
			const p = history[i];
			const when = Number.isInteger(p.day)
				? new Date(p.day * 86400000).toISOString().slice(0, 10)
				: Number.isFinite(year)
					? (year + p.dt).toFixed(1)
					: `${p.dt < 0 ? '−' : '+'}${Math.abs(p.dt).toFixed(1)}`;
			const lat = `${p.lat < 0 ? '−' : '+'}${Math.abs(p.lat).toFixed(1)}°`;
			return { x: view.px[i], y: view.py[i], r: 4, wing: true, lines: [`${when} · ${lat}`, areaText(p.area)] };
		}
		const spot = spots.find((s) => s.index === code);
		return spot ? { ...spot, lines: [spot.id, areaText(spot.area)] } : null;
	};
	const chosen = resolve(selected);
	const marked = [];
	for (const code of new Set([chosen, resolve(hover)])) {
		const target = code >= 0 ? targetOf(code) : null;
		if (target) marked.push({ target, active: code === chosen });
	}
	for (const { target, active } of marked) {
		ctx.strokeStyle = active ? P.selected : P.hover;
		if (target.wing) {
			ctx.lineWidth = 0.6;
			ctx.beginPath();
			ctx.moveTo(target.x, L.cy - L.half);
			ctx.lineTo(target.x, L.cy + L.half);
			ctx.stroke();
			ctx.fillStyle = P.points[3];
			ctx.fillRect(target.x - 1.5, target.y - 1.5, 3, 3);
		}
		ctx.lineWidth = active ? 2 : 1.5;
		ctx.beginPath();
		ctx.arc(target.x, target.y, target.r + 3, 0, TAU);
		ctx.stroke();
	}
	const used = [];
	for (const { target, active } of marked) {
		paintLabel(ctx, L, P, target, active ? P.selected : P.hover, used);
	}

	return function hit(x, y) {
		if (!Number.isFinite(x) || !Number.isFinite(y)) return -1;
		const inside = Math.hypot(x - L.cx, y - L.cy) <= L.R;
		let found = -1;
		let nearest = 1;
		for (const spot of spots) {
			const reach = inside ? Math.max(12, spot.r + 3) : spot.r + 4;
			const d = Math.hypot(x - spot.x, y - spot.y) / reach;
			if (d <= nearest) {
				nearest = d;
				found = spot.index;
			}
		}
		if (found >= 0 || inside) return found;
		let best = 64;
		for (let i = 0; i < view.px.length; i++) {
			const dx = view.px[i] - x;
			const dy = view.py[i] - y;
			const d = dx * dx + dy * dy;
			if (d < best) {
				best = d;
				found = HISTORY + i;
			}
		}
		return found;
	};
}
