// mind59.mjs
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const EYE = 5.2;
const BEAD = 0.77;
const RIM_IN = 0.86;
const RIM_OUT = 1.38;
const SYMBOLS = "'Apple Symbols','Segoe UI Symbol','Noto Sans Symbols 2','Noto Sans Symbols',serif";
const LABELS = "system-ui,-apple-system,'Segoe UI',sans-serif";
const GOLD = [226, 184, 92];
const PALE = [255, 239, 196];
const BRONZE = [139, 94, 42];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d) => (Number.isFinite(v) ? v : d);
const wrap = (v, n) => ((v % n) + n) % n;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) =>
	`rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${clamp(a, 0, 1).toFixed(3)})`;
const isPlanet = (code) => Number.isInteger(code) && code >= 0 && code < 10;
const textGlyph = (g) => `${String(g ?? '').replace(/[\uFE0E\uFE0F]/g, '')}\uFE0E`;

function random(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = Math.imul(a ^ (a >>> 15), a | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function parseColor(ctx, value) {
	ctx.fillStyle = '#e2b85c';
	if (value) ctx.fillStyle = value;
	const text = String(ctx.fillStyle);
	let m = /^#([\da-f]{3,8})$/i.exec(text);
	if (m) {
		const hex = m[1].length < 6 ? [...m[1]].map((c) => c + c).join('') : m[1];
		return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
	}
	m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(text);
	return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : GOLD;
}

/** Point on the wheel plane; longitude runs counterclockwise from above. */
export function wheelPoint59(lon, radius, y = 0) {
	return [Math.cos(lon * RAD) * radius, y, -Math.sin(lon * RAD) * radius];
}

/** Perspective camera, fitted so the wheel and network stay in frame at any roll. */
export function view59(w, h, roll = 0, tilt = 26) {
	const t = clamp(num(tilt, 26), 12, 78) * RAD;
	const turn = num(roll, 0);
	const [st, ct, sr, cr] = [Math.sin(t), Math.cos(t), Math.sin(turn * RAD), Math.cos(turn * RAD)];
	const camera = (u, y, q) => {
		const depth = q * ct + y * st;
		const k = EYE / (EYE - depth);
		return [u * k, (q * st - y * ct) * k, k, depth];
	};
	let [right, top, bottom] = [0, Infinity, -Infinity];
	for (const [r, y] of [
		[1.34, 0],
		[1.04, -0.12],
		[0.86, 0.4],
		[0.5, 1.34]
	]) {
		for (let i = 0; i < 48; i++) {
			const p = camera(Math.cos((i / 48) * TAU) * r, y, Math.sin((i / 48) * TAU) * r);
			right = Math.max(right, p[0]);
			top = Math.min(top, p[1]);
			bottom = Math.max(bottom, p[1]);
		}
	}
	const pad = clamp(w * 0.025, 6, 20);
	const s = Math.max(1, Math.min((w - pad * 2) / (right * 2), (h - pad * 2) / (bottom - top)));
	const cx = w / 2;
	const cy = h / 2 - (s * (top + bottom)) / 2;
	return {
		s,
		project(x, y, z) {
			const p = camera(x * cr - z * sr, y, x * sr + z * cr);
			return [cx + p[0] * s, cy + p[1] * s, p[2], p[3]];
		},
		unproject(px, py) {
			const u = (px - cx) / s;
			const v = (py - cy) / s;
			const den = EYE * st + v * ct;
			if (!(den > 0.01)) return { radius: Infinity, lon: 0 };
			const q = (v * EYE) / den;
			const x = (u * (EYE - q * ct)) / EYE;
			return { radius: Math.hypot(x, q), lon: wrap(Math.atan2(-q, x) / RAD + turn, 360) };
		}
	};
}

/** Floating nodes near their longitudes, relaxed apart so conjunctions stay distinct. */
export function layout59(lons = []) {
	const nodes = Array.from({ length: 10 }, (_, i) =>
		wheelPoint59(num(lons[i], 0), 0.34 + 0.28 * ((i * 0.618) % 1), 0.46 + 0.62 * ((i * 0.382 + 0.2) % 1))
	);
	for (let pass = 0; pass < 100; pass++) {
		for (let i = 0; i < 10; i++) {
			for (let j = i + 1; j < 10; j++) {
				const d = nodes[i].map((v, n) => v - nodes[j][n]);
				const gap = Math.hypot(...d) || 0.001;
				if (gap >= 0.42) continue;
				const push = ((0.42 - gap) / gap) * 0.35;
				for (let n = 0; n < 3; n++) {
					nodes[i][n] += d[n] * push;
					nodes[j][n] -= d[n] * push;
				}
			}
		}
		for (const p of nodes) {
			const fit = Math.min(1, 0.66 / (Math.hypot(p[0], p[2]) || 1));
			p[0] *= fit;
			p[2] *= fit;
			p[1] = clamp(p[1], 0.42, 1.1);
		}
	}
	return nodes;
}

/** Excitation 0..1: slow rise before an event, full on its day, faster decay after. */
export function firing59(events, day, target) {
	const now = Math.floor(num(day, 0));
	let power = 0;
	for (const e of events ?? []) {
		if (e.target !== target || !Number.isFinite(e.day)) continue;
		const gap = Math.floor(e.day) - now;
		power = Math.max(power, gap >= 0 ? Math.exp(-gap / 6) : Math.exp(gap / 2.5));
	}
	return power;
}

const unit = (v) => {
	const d = Math.hypot(...v) || 1;
	return v.map((n) => n / d);
};

function strand(a, b, c, d, amp, seed, steps = 26) {
	const rnd = random(seed);
	const phase = Array.from({ length: 6 }, () => rnd() * TAU);
	return Array.from({ length: steps + 1 }, (_, i) => {
		const t = i / steps;
		const q = 1 - t;
		const sway = Math.sin(Math.PI * t) * amp;
		return a.map(
			(v, n) =>
				q * q * q * v +
				3 * q * q * t * b[n] +
				3 * q * t * t * c[n] +
				t * t * t * d[n] +
				sway * (Math.sin(t * 15 + phase[n]) + 0.45 * Math.sin(t * 39 + phase[n + 3]))
		);
	});
}

const geometryCache = new Map();

function geometry(lons) {
	const key = Array.from({ length: 10 }, (_, i) => num(lons?.[i], 0)).join();
	if (geometryCache.has(key)) return geometryCache.get(key);
	const nodes = layout59(lons);
	const cells = nodes.map((node, i) => {
		const rnd = random(5901 + i * 977);
		const levels = [[], [], [], [], []];
		const bend = (d, amount) => unit(d.map((v) => v + (rnd() - 0.5) * amount));
		const grow = (from, dir, len, level) => {
			let p = from;
			let heading = dir;
			for (let n = 0; n < 2; n++) {
				heading = bend(heading, 0.65);
				const next = p.map((v, m) => v + heading[m] * len * 0.5);
				levels[level].push([p, next]);
				p = next;
			}
			if (level === 4) return;
			for (let n = 0; n < 2; n++) grow(p, bend(heading, 1.55), len * (0.68 + rnd() * 0.2), level + 1);
		};
		for (let n = 0; n < 8; n++) {
			const y = 1 - (2 * (n + 0.5)) / 8;
			const a = n * 2.39996 + i;
			const flat = Math.sqrt(1 - y * y);
			grow(node, bend([Math.cos(a) * flat, y, Math.sin(a) * flat], 0.5), 0.072 + rnd() * 0.024, 0);
		}
		const foot = wheelPoint59(num(lons?.[i], 0), BEAD, 0.012);
		const low = [node[0], node[1] * 0.55, node[2]];
		const high = [foot[0], node[1] * 0.42, foot[2]];
		const axons = [0.012, 0.022, 0.03].map((amp, n) => strand(node, low, high, foot, amp, 71 + i * 31 + n));
		const twigs = [];
		for (let n = 5; n < 26; n += 2) {
			let p = axons[0][n];
			let dir = unit([rnd() - 0.5, rnd() - 0.65, rnd() - 0.5]);
			for (let m = 0; m < 3; m++) {
				dir = bend(dir, 0.9);
				const next = p.map((v, q) => Math.max(q === 1 ? 0.005 : -9, v + dir[q] * 0.028));
				twigs.push([p, next]);
				p = next;
			}
		}
		const normal = unit([rnd() - 0.5, 0.55 + rnd() * 0.5, rnd() - 0.5]);
		const u = unit([normal[1], -normal[0], 0]);
		const v = [
			normal[1] * u[2] - normal[2] * u[1],
			normal[2] * u[0] - normal[0] * u[2],
			normal[0] * u[1] - normal[1] * u[0]
		];
		const arms = 2 + (i % 3 === 1 ? 1 : 0);
		const dust = Array.from({ length: 480 }, (_, n) => {
			const r = Math.pow(rnd(), 0.72);
			const scatter = (rnd() + rnd() + rnd() - 1.5) * (0.55 + (1 - r) * 0.6);
			return {
				r,
				a: ((n % arms) / arms) * TAU + Math.log(r * 9 + 1) * 2.5 + scatter,
				y: (rnd() - 0.5) * 0.035 * (1.2 - r),
				size: 0.5 + rnd() * rnd() * 1.7,
				light: 0.35 + rnd() * 0.65
			};
		});
		return { node, foot, levels, axons, twigs, normal, u, v, dust, spin: i % 2 ? -1 : 1 };
	});
	if (geometryCache.size > 7) geometryCache.delete(geometryCache.keys().next().value);
	geometryCache.set(key, cells);
	return cells;
}

export function mind59(canvas, options = {}) {
	const { roll = 0, tilt = 26, dark = true, galaxies = false, selected = -1, hover = -1 } = options;
	const lons = Array.from({ length: 10 }, (_, i) => num(options.lons?.[i], 0));
	const names = options.names ?? [];
	const glyph = options.glyph ?? [];
	const signs = options.signs ?? [];
	const days = Math.max(1, Math.round(num(options.days, 365)));
	const day = clamp(num(options.day, 0), 0, days);
	const events = (options.events ?? []).filter((e) => Number.isFinite(e?.day) && isPlanet(e.target));
	const links = (options.links ?? []).filter((l) => isPlanet(l?.a) && isPlanet(l?.b) && l.a !== l.b);
	const w = canvas.clientWidth || 320;
	const h = canvas.clientHeight || Math.round(w * 0.82);
	const dpr = clamp(num(globalThis.devicePixelRatio, 1), 1, 2.5);
	const [pixelW, pixelH] = [Math.round(w * dpr), Math.round(h * dpr)];
	if (canvas.width !== pixelW) canvas.width = pixelW;
	if (canvas.height !== pixelH) canvas.height = pixelH;

	const ctx = canvas.getContext('2d');
	const view = view59(w, h, roll, tilt);
	const { s, project } = view;
	const cells = geometry(lons);
	const spots = cells.map((c) => project(...c.node));
	const radii = spots.map((p) => clamp(s * 0.048 * p[2], 8, 21));
	const dayLon = (d) => lons[0] + (d / days) * 360;

	const hit = (x, y) => {
		if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > w || y > h) return -1;
		let best = -1;
		let nearest = Infinity;
		spots.forEach((p, i) => {
			const d = Math.hypot(x - p[0], y - p[1]);
			if (d <= Math.max(radii[i] + 4, Math.min(22, w * 0.045)) && d < nearest) {
				best = i;
				nearest = d;
			}
		});
		if (best >= 0) return best;
		const at = view.unproject(x, y);
		if (at.radius < RIM_IN || at.radius > RIM_OUT) return -1;
		return 10 + Math.min(days - 1, Math.floor((wrap(at.lon - lons[0], 360) / 360) * days));
	};
	if (!ctx) return hit;

	const fine = clamp(s / 270, 0.45, 1.5);
	const ink = dark ? GOLD : BRONZE;
	const bright = dark ? PALE : [92, 57, 20];
	const blend = dark ? 'lighter' : 'source-over';
	const jewel = Array.from({ length: 10 }, (_, i) => parseColor(ctx, options.colors?.[i]));
	const tones = jewel.map((c) => (dark ? mix(c, [255, 255, 255], 0.12) : mix(c, [58, 34, 18], 0.28)));
	const fire = tones.map((_, i) => firing59(events, day, i));
	const focus = isPlanet(hover) ? hover : isPlanet(selected) ? selected : -1;
	const related = new Set([focus]);
	for (const l of links) {
		if (l.a === focus) related.add(l.b);
		if (l.b === focus) related.add(l.a);
	}
	const emphasis = (i) => (focus < 0 || i === focus ? 1 : related.has(i) ? 0.78 : 0.32);

	const glow = (x, y, r, color, alpha) => {
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, css(color, alpha));
		g.addColorStop(0.35, css(color, alpha * 0.36));
		g.addColorStop(1, css(color, 0));
		ctx.fillStyle = g;
		ctx.fillRect(x - r, y - r, r * 2, r * 2);
	};
	const stroke = (color, width, alpha) => {
		ctx.strokeStyle = css(color, alpha);
		ctx.lineWidth = width;
		ctx.stroke();
	};
	const trace = (points) =>
		points.forEach((p, i) => {
			const q = project(...p);
			if (i) ctx.lineTo(q[0], q[1]);
			else ctx.moveTo(q[0], q[1]);
		});
	const segments = (list) => {
		ctx.beginPath();
		for (const pair of list) trace(pair);
	};
	const circle = (r, y = 0) => {
		trace(Array.from({ length: 96 }, (_, i) => wheelPoint59(i * 3.75, r, y)));
		ctx.closePath();
	};
	const spoke = (lon, a, b) => trace([wheelPoint59(lon, a), wheelPoint59(lon, b)]);

	// Sky
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'source-over';
	ctx.setLineDash([]);
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	const sky = ctx.createLinearGradient(0, 0, 0, h);
	sky.addColorStop(0, dark ? '#050a1b' : '#fffaf0');
	sky.addColorStop(0.55, dark ? '#0a1430' : '#f7ecd6');
	sky.addColorStop(1, dark ? '#040715' : '#ead8b7');
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);
	glow(w * 0.24, h * 0.24, w * 0.48, dark ? [62, 78, 170] : [255, 255, 255], dark ? 0.2 : 0.7);
	glow(w * 0.8, h * 0.38, w * 0.42, dark ? [112, 58, 138] : [238, 201, 137], dark ? 0.14 : 0.24);
	const starRandom = random(590059);
	const starCount = Math.round(clamp((w * h) / 1500, 60, 440));
	for (let i = 0; i < starCount; i++) {
		const [x, y, m] = [starRandom() * w, starRandom() * h, starRandom()];
		const size = 0.45 + m * m * 1.2;
		ctx.fillStyle = css(
			dark ? mix([176, 201, 255], PALE, starRandom()) : BRONZE,
			(dark ? 0.24 : 0.08) + m * m * 0.4
		);
		ctx.fillRect(x, y, size, size);
		if (dark && m > 0.985) glow(x, y, 7, PALE, 0.35);
	}

	// Gold plinth
	const metal = ctx.createLinearGradient(w / 2 - s * 1.1, 0, w / 2 + s * 1.1, 0);
	const metalStops = dark
		? ['#4a2e12', '#c99643', '#6e481d', '#f5d88f', '#8a5d27', '#d9aa55', '#432910']
		: ['#a87735', '#ecd099', '#bd8b45', '#fff0c8', '#c59653', '#edd19a', '#9d6d30'];
	metalStops.forEach((c, i) => metal.addColorStop(i / 6, c));
	const base = project(0, -0.1, 0);
	glow(base[0], base[1], s * 1.5, ink, dark ? 0.2 : 0.25);
	for (let i = 0; i <= 8; i++) {
		ctx.beginPath();
		circle(1.035 - Math.sin((i / 8) * Math.PI) * 0.018, -0.1 + i * 0.0125);
		ctx.fillStyle = metal;
		ctx.fill();
		stroke(i % 4 ? [54, 31, 12] : PALE, 0.7 * fine, i % 4 ? 0.28 : 0.55);
	}
	ctx.beginPath();
	circle(0.995);
	ctx.fillStyle = dark ? 'rgba(12,17,38,0.86)' : 'rgba(255,248,231,0.86)';
	ctx.fill();
	for (let i = 0; i < 12; i += 2) {
		const steps = Array.from({ length: 11 }, (_, n) => i * 30 + n * 3);
		ctx.beginPath();
		trace([...steps.map((a) => wheelPoint59(a, 0.99)), ...steps.toReversed().map((a) => wheelPoint59(a, 0.815))]);
		ctx.closePath();
		ctx.fillStyle = css(ink, dark ? 0.16 : 0.18);
		ctx.fill();
	}
	ctx.beginPath();
	circle(0.8);
	const center = project(0, 0, 0);
	const glass = ctx.createRadialGradient(center[0], center[1], 0, center[0], center[1], s);
	glass.addColorStop(0, dark ? '#1c2854' : '#fffdf6');
	glass.addColorStop(0.65, dark ? '#0b1431' : '#f6e8ca');
	glass.addColorStop(1, dark ? '#070c20' : '#e7cd9b');
	ctx.fillStyle = glass;
	ctx.fill();
	for (const [r, width, alpha] of [
		[0.995, 1.8, 0.95],
		[0.812, 1.5, 0.9],
		[0.8, 0.6, 0.6],
		[0.6, 0.5, 0.3],
		[0.4, 0.5, 0.26],
		[0.2, 0.5, 0.3]
	]) {
		ctx.beginPath();
		circle(r);
		stroke(ink, width * fine, alpha);
	}
	ctx.beginPath();
	for (let a = 0; a < 360; a += w < 430 ? 5 : 1) spoke(a, 0.995, a % 10 === 0 ? 0.965 : a % 5 === 0 ? 0.975 : 0.984);
	stroke(ink, 0.6 * fine, 0.75);
	ctx.beginPath();
	for (let a = 0; a < 360; a += 30) spoke(a, 0.2, 0.995);
	stroke(ink, 0.8 * fine, 0.38);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	for (let i = 0; i < 12; i++) {
		const p = project(...wheelPoint59(i * 30 + 15, 0.892));
		ctx.font = `${clamp(s * 0.092 * p[2], 10, 31).toFixed(1)}px ${SYMBOLS}`;
		ctx.lineWidth = 3 * fine;
		ctx.strokeStyle = dark ? 'rgba(5,8,22,0.85)' : 'rgba(255,250,235,0.9)';
		ctx.strokeText(textGlyph(signs[i]), p[0], p[1]);
		ctx.fillStyle = css(bright);
		ctx.fillText(textGlyph(signs[i]), p[0], p[1]);
	}

	// Year of transits around the rim
	ctx.beginPath();
	circle(1.055);
	stroke(ink, 0.7 * fine, 0.45);
	ctx.beginPath();
	circle(1.3);
	stroke(ink, 0.5 * fine, 0.2);
	ctx.beginPath();
	for (let i = 0; i < 12; i++) spoke(dayLon((i * days) / 12), 1.04, 1.075);
	stroke(ink, fine, 0.75);
	const perDay = new Map();
	for (const e of events) perDay.set(Math.floor(e.day), (perDay.get(Math.floor(e.day)) ?? 0) + 1);
	const used = new Map();
	const bars = events.map((e) => {
		const d = Math.floor(e.day);
		const slot = used.get(d) ?? 0;
		used.set(d, slot + 1);
		const span = 0.21 / perDay.get(d);
		const from = 1.072 + slot * span;
		return { target: e.target, gap: d - Math.floor(day), lon: dayLon(e.day), from, to: from + span * 0.86 };
	});
	ctx.globalCompositeOperation = blend;
	for (let i = 0; i < 10; i++) {
		ctx.beginPath();
		for (const b of bars) if (b.target === i) spoke(b.lon, b.from, b.to);
		stroke(tones[i], 5.5 * fine, 0.16 * emphasis(i));
		stroke(tones[i], Math.max(1.1, 1.7 * fine), 0.92 * emphasis(i));
	}
	for (const b of bars) {
		if (b.gap < -3 || b.gap > 12) continue;
		const power = b.gap >= 0 ? Math.exp(-b.gap / 6) : Math.exp(b.gap / 2.5);
		const p = project(...wheelPoint59(b.lon, b.to));
		glow(p[0], p[1], s * (0.05 + power * 0.08), tones[b.target], power * 0.75 * emphasis(b.target));
	}

	// Day hands
	const drawHand = (d, strength) => {
		const lon = dayLon(Number.isInteger(d) ? Math.min(d, days - 1) + 0.5 : d);
		const tip = project(...wheelPoint59(lon, 1.31));
		const color = dark ? GOLD : [176, 112, 30];
		ctx.beginPath();
		spoke(lon, 0.05, 1.31);
		stroke(color, 9 * fine, 0.16 * strength);
		ctx.beginPath();
		trace([
			wheelPoint59(lon + 90, 0.018),
			wheelPoint59(lon, 1.31),
			wheelPoint59(lon - 90, 0.018),
			wheelPoint59(lon + 180, 0.1)
		]);
		ctx.closePath();
		ctx.fillStyle = css(color, 0.95 * strength);
		ctx.fill();
		stroke(bright, 0.8 * fine, 0.85 * strength);
		glow(tip[0], tip[1], s * 0.15, color, 0.8 * strength);
		const r = 5.5 * fine;
		ctx.beginPath();
		ctx.moveTo(tip[0], tip[1] - r);
		ctx.lineTo(tip[0] + r * 0.7, tip[1]);
		ctx.lineTo(tip[0], tip[1] + r);
		ctx.lineTo(tip[0] - r * 0.7, tip[1]);
		ctx.closePath();
		ctx.fillStyle = css(bright, strength);
		ctx.fill();
	};
	const hoverDay = Number.isInteger(hover) && hover >= 10 && hover < 10 + days ? hover - 10 : -1;
	if (hoverDay >= 0 && hoverDay !== Math.floor(day)) drawHand(hoverDay, 0.4);
	drawHand(day, 1);
	glow(center[0], center[1], s * 0.13, ink, 0.7);

	// Natal aspect filaments
	const aspectColor = (angle) => {
		const a = Math.round(num(angle, 0));
		if (a === 90 || a === 180) return dark ? [255, 105, 128] : [165, 45, 66];
		if (a === 60 || a === 120) return dark ? [92, 205, 255] : [25, 102, 145];
		return dark ? [255, 214, 126] : [145, 96, 28];
	};
	links.forEach((l, index) => {
		const [a, b] = [cells[l.a].node, cells[l.b].node];
		const lift = 0.05 + (index % 4) * 0.022;
		const at = (t) => a.map((v, n) => v + (b[n] - v) * t + (n === 1 ? lift : 0));
		const power = Math.max(fire[l.a], fire[l.b]);
		const shown = focus < 0 ? 0.72 : l.a === focus || l.b === focus ? 1 : 0.14;
		const color = aspectColor(l.angle);
		const paths = [0.006, 0.015, 0.024].map((amp, n) =>
			strand(a, at(0.33), at(0.67), b, amp, 3001 + index * 13 + n)
		);
		ctx.beginPath();
		trace(paths[0]);
		stroke(color, (5 + power * 5) * fine, (0.1 + power * 0.12) * shown);
		stroke(mix(color, bright, 0.3), (1 + power) * fine, (0.62 + power * 0.38) * shown);
		ctx.beginPath();
		trace(paths[1]);
		trace(paths[2]);
		stroke(color, 0.6 * fine, 0.42 * shown);
		for (let n = 0; n < 2; n++) {
			const t = wrap(day * 0.13 + index * 0.37 + n * 0.5, 1);
			const p = project(...paths[0][Math.floor(t * 26)]);
			glow(p[0], p[1], (4 + power * 7) * fine, bright, (0.4 + power * 0.5) * shown);
		}
	});

	// Axons, dendrites and galaxies, far to near
	const order = spots.map((_, i) => i).sort((a, b) => spots[a][3] - spots[b][3]);
	for (const i of order) {
		const cell = cells[i];
		const color = tones[i];
		const show = emphasis(i);
		const power = fire[i];
		const foot = project(...cell.foot);
		const under = project(cell.node[0], 0, cell.node[2]);
		glow(under[0], under[1], s * 0.2, color, (0.08 + power * 0.16) * show);
		if (galaxies) ctx.setLineDash([1.2 * fine, 3.4 * fine]);
		ctx.beginPath();
		trace(cell.axons[0]);
		stroke(color, (5 + power * 5) * fine, (0.09 + power * 0.14) * show);
		stroke(mix(color, bright, 0.22), (1.15 + power) * fine, (0.72 + power * 0.28) * show);
		ctx.beginPath();
		trace(cell.axons[1]);
		trace(cell.axons[2]);
		stroke(color, 0.6 * fine, 0.5 * show);
		ctx.setLineDash([]);
		if (!galaxies) {
			segments(cell.twigs);
			stroke(color, 0.55 * fine, 0.6 * show);
		}
		if (power > 0.12) {
			const bolt = random(Math.floor(day) * 101 + i * 7 + 1);
			ctx.beginPath();
			trace(
				cell.axons[0].map((p, n) =>
					n === 0 || n === 26
						? p
						: p.map((v, m) => Math.max(m === 1 ? 0.005 : -9, v + (bolt() - 0.5) * 0.065))
				)
			);
			stroke(bright, 0.9 * fine, power * 0.85 * show);
		}
		glow(foot[0], foot[1], s * (0.055 + power * 0.05), color, 0.75 * show);
		ctx.beginPath();
		ctx.arc(foot[0], foot[1], 2.6 * fine, 0, TAU);
		ctx.fillStyle = css(mix(color, bright, 0.4), show);
		ctx.fill();

		const p = spots[i];
		glow(p[0], p[1], s * (0.2 + power * 0.18), color, (0.28 + power * 0.42) * show);
		if (galaxies) {
			const reach = 0.205;
			const edge = (axis) => project(...cell.node.map((v, n) => v + axis[n] * reach));
			const [u, v] = [edge(cell.u), edge(cell.v)];
			ctx.save();
			ctx.transform(u[0] - p[0], u[1] - p[1], v[0] - p[0], v[1] - p[1], p[0], p[1]);
			glow(0, 0, 1.1, color, (0.5 + power * 0.3) * show);
			ctx.restore();
			const count = w < 430 ? 270 : 480;
			const shades = [mix(color, bright, 0.7), color, mix(color, dark ? [116, 130, 255] : [104, 58, 92], 0.35)];
			for (let n = 0; n < count; n++) {
				const d = cell.dust[n];
				const a = cell.spin * (d.a - day * 0.035);
				const [x, y] = [Math.cos(a) * d.r * reach, Math.sin(a) * d.r * reach];
				const q = project(...cell.node.map((c, m) => c + cell.u[m] * x + cell.v[m] * y + cell.normal[m] * d.y));
				const size = Math.max(0.6, d.size * fine * q[2]);
				ctx.fillStyle = css(shades[d.r < 0.28 ? 0 : d.r < 0.72 ? 1 : 2], d.light * (1.05 - d.r * 0.45) * show);
				ctx.fillRect(q[0] - size / 2, q[1] - size / 2, size, size);
			}
		} else {
			const depth = w < 430 ? 4 : 5;
			for (let level = depth - 1; level >= 0; level--) {
				segments(cell.levels[level]);
				const width = [2.7, 1.75, 1.1, 0.7, 0.45][level] * fine;
				if (level < 2) stroke(color, width * 3.2, (0.1 + power * 0.12) * show);
				stroke(mix(color, bright, 0.1 + power * 0.45), Math.max(0.35, width), (0.88 - level * 0.11) * show);
			}
			cell.levels[depth - 1].forEach(([, end], n) => {
				if (n % 4 !== 1) return;
				const q = project(...end);
				const size = (1 + power * 1.2) * fine;
				ctx.fillStyle = css(bright, (0.5 + power * 0.5) * show);
				ctx.fillRect(q[0] - size / 2, q[1] - size / 2, size, size);
			});
		}
	}

	// Jewel nuclei
	ctx.globalCompositeOperation = 'source-over';
	for (const i of order) {
		const [x, y] = spots[i];
		const r = radii[i];
		const show = Math.max(0.5, emphasis(i));
		const power = fire[i];
		const color = jewel[i];
		glow(x, y, r * (2.2 + power * 1.5), galaxies ? mix(color, PALE, 0.55) : color, (0.55 + power * 0.4) * show);
		const gem = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
		gem.addColorStop(0, css(mix(color, [255, 255, 255], 0.82)));
		gem.addColorStop(0.38, css(mix(color, [255, 255, 255], 0.12 + power * 0.35)));
		gem.addColorStop(1, css(mix(color, [8, 10, 30], 0.55 - power * 0.25)));
		ctx.globalAlpha = show;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		ctx.fillStyle = gem;
		ctx.fill();
		stroke(ink, 1.3 * fine, 0.95);
		ctx.beginPath();
		for (let n = 0; n < 6; n++) {
			const a = (n / 6) * TAU + i * 0.4;
			const b = a + TAU / 6;
			ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
			ctx.lineTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
			ctx.lineTo(x + Math.cos(b) * r * 0.62, y + Math.sin(b) * r * 0.62);
		}
		stroke([255, 255, 255], 0.55 * fine, 0.38);
		ctx.font = `600 ${Math.max(11, r * 1.3).toFixed(1)}px ${SYMBOLS}`;
		ctx.lineWidth = Math.max(2, r * 0.2);
		ctx.strokeStyle = 'rgba(6,9,25,0.78)';
		ctx.strokeText(textGlyph(glyph[i]), x, y + r * 0.04);
		ctx.fillStyle = '#fffdf5';
		ctx.fillText(textGlyph(glyph[i]), x, y + r * 0.04);
		if (i === focus || i === selected || power > 0.98) {
			ctx.beginPath();
			ctx.arc(x, y, r + 4 * fine, 0, TAU);
			stroke(i === focus || i === selected ? bright : tones[i], 1.6 * fine, 0.95);
		}
		ctx.globalAlpha = 1;
	}

	// Names, most important first, skipping collisions
	const boxes = spots.map((p, i) => [p[0] - radii[i], p[1] - radii[i], p[0] + radii[i], p[1] + radii[i]]);
	const size = clamp(w * 0.017, 10.5, 13);
	const rank = (i) => (i === focus ? 3 : i === selected ? 2 : fire[i]);
	ctx.font = `600 ${size.toFixed(1)}px ${LABELS}`;
	for (const i of [...order].sort((a, b) => rank(b) - rank(a))) {
		const important = rank(i) >= 0.6;
		if (!names[i] || (w < 430 && !important)) continue;
		const half = ctx.measureText(String(names[i])).width / 2 + 2;
		const tall = size * 0.62;
		const [x, y] = spots[i];
		const gap = radii[i] + tall + 4;
		const places = [
			[x, y + gap],
			[x, y - gap],
			[x + radii[i] + half + 4, y],
			[x - radii[i] - half - 4, y]
		].map(([px, py]) => [
			clamp(px, half + 3, Math.max(half + 3, w - half - 3)),
			clamp(py, tall + 3, Math.max(tall + 3, h - tall - 3))
		]);
		const free = places.find(([px, py]) =>
			boxes.every((b) => px + half < b[0] || px - half > b[2] || py + tall < b[1] || py - tall > b[3])
		);
		const place = free ?? (i === focus ? places[0] : null);
		if (!place) continue;
		boxes.push([place[0] - half, place[1] - tall, place[0] + half, place[1] + tall]);
		ctx.lineWidth = 3.5;
		ctx.strokeStyle = dark ? 'rgba(4,8,23,0.88)' : 'rgba(255,250,237,0.94)';
		ctx.strokeText(String(names[i]), ...place);
		ctx.fillStyle = css(bright, Math.max(0.65, emphasis(i)));
		ctx.fillText(String(names[i]), ...place);
	}
	return hit;
}
