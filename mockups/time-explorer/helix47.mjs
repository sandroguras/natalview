// helix47.mjs
// Sun strand and opposite Earth strand over time, one turn per year. Past is left and near,
// future is right and receding. Give the canvas an explicit CSS width and height.
const RAD = Math.PI / 180;
const YEAR = 365.2422;
const RIM = 1.54;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mod = (v, n) => ((v % n) + n) % n;
const smooth = (v) => {
	const t = clamp(v, 0, 1);
	return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(v)).join(',')},${+a.toFixed(3)})`;

const DARK = {
	bg0: [21, 33, 66],
	bg1: [6, 10, 27],
	sun: [255, 226, 162],
	sunHot: [255, 251, 236],
	earth: [150, 200, 255],
	earthHot: [232, 245, 255],
	hoop: [214, 178, 104],
	ink: [240, 226, 194],
	elements: [
		[255, 138, 96],
		[142, 208, 132],
		[246, 212, 112],
		[88, 194, 234]
	]
};
const LIGHT = {
	bg0: [254, 251, 243],
	bg1: [241, 231, 210],
	sun: [172, 114, 34],
	sunHot: [222, 170, 84],
	earth: [70, 110, 158],
	earthHot: [138, 176, 214],
	hoop: [146, 104, 48],
	ink: [78, 56, 30],
	elements: [
		[196, 74, 42],
		[76, 128, 60],
		[174, 126, 16],
		[34, 116, 156]
	]
};

/** Pure geometry in CSS pixels, shared by the renderer, hit testing and the tests. */
export function geometry47({ width, height, events, at, sun, roll = 0, tilt = 40, years }) {
	const lean = clamp(tilt, 15, 80);
	const yaw = lean * 0.8 * RAD,
		pitch = (8 + lean * 0.2) * RAD;
	const cy = Math.cos(yaw),
		sy = Math.sin(yaw),
		cp = Math.cos(pitch),
		sp = Math.sin(pitch);
	const half = (years * YEAR) / 2;
	const raw = (L, x, y, z) => {
		const depth = x * sy + z * cy;
		const far = depth * cp - y * sp;
		const D = 2.4 * L + 5,
			p = D / (D + far);
		return { x: (x * cy - z * sy) * p, y: -(y * cp + depth * sp) * p, z: far, p };
	};
	// Bounds use whole circles, so rotating the zodiac never changes the framing.
	const bounds = (L) => {
		let x0 = Infinity,
			x1 = -Infinity,
			y0 = Infinity,
			y1 = -Infinity;
		for (const [x, r] of [
			[0, RIM],
			[-L, 1],
			[L, 1]
		]) {
			for (let i = 0; i < 48; i++) {
				const q = raw(L, x, Math.sin(i * 7.5 * RAD) * r, Math.cos(i * 7.5 * RAD) * r);
				x0 = Math.min(x0, q.x);
				x1 = Math.max(x1, q.x);
				y0 = Math.min(y0, q.y);
				y1 = Math.max(y1, q.y);
			}
		}
		return { x0, y0, w: x1 - x0, h: y1 - y0 };
	};
	const pad = Math.max(10, Math.min(width, height) * 0.045);
	const roomX = Math.max(1, width - pad * 2),
		roomY = Math.max(1, height - pad * 2);
	let length = 1.4,
		top = 9;
	for (let i = 0; i < 18; i++) {
		const m = (length + top) / 2,
			b = bounds(m);
		if (b.w / b.h < roomX / roomY && b.h < 4.3) length = m;
		else top = m;
	}
	const box = bounds(length);
	const scale = Math.min(roomX / box.w, roomY / box.h);
	const ox = width / 2 - (box.x0 + box.w / 2) * scale;
	const oy = height / 2 - (box.y0 + box.h / 2) * scale;

	// Unwrap true longitudes against mean motion, then interpolate between lunations.
	const rate = 360 / YEAR;
	const knots = [{ jd: at, lon: sun }, ...events]
		.map(({ jd, lon }) => {
			const mean = sun + (jd - at) * rate;
			return { jd, lon: mean + mod(lon - mean + 180, 360) - 180 };
		})
		.sort((a, b) => a.jd - b.jd);
	const lonAt = (jd) => {
		const last = knots[knots.length - 1];
		if (jd <= knots[0].jd) return knots[0].lon + (jd - knots[0].jd) * rate;
		if (jd >= last.jd) return last.lon + (jd - last.jd) * rate;
		let lo = 0,
			hi = knots.length - 1;
		while (hi - lo > 1) {
			const m = (lo + hi) >> 1;
			if (knots[m].jd <= jd) lo = m;
			else hi = m;
		}
		const a = knots[lo],
			b = knots[hi];
		return a.lon + ((b.lon - a.lon) * (jd - a.jd)) / (b.jd - a.jd || 1);
	};
	const xOf = (jd) => ((jd - at) / half) * length;
	/** A negative radius gives the opposite point. The zodiac runs counterclockwise. */
	const place = (x, lon, radius = 1) => {
		const a = (lon + roll) * RAD;
		const q = raw(length, x, -Math.sin(a) * radius, Math.cos(a) * radius);
		return { x: ox + q.x * scale, y: oy + q.y * scale, z: q.z, p: q.p };
	};
	const rungs = events.map((e) => {
		const x = xOf(e.jd),
			a = place(x, e.lon),
			b = place(x, e.lon, -1);
		// The new Moon stands with the Sun, the full Moon opposite. Color follows the Moon's sign.
		const sign = Math.floor(mod(e.lon + (e.full ? 180 : 0), 360) / 30) % 12;
		return { x, a, b, moon: e.full ? b : a, plain: e.full ? a : b, sign };
	});
	return { half, length, scale, lonAt, xOf, place, rungs };
}

function hitTester(rungs) {
	return (x, y) => {
		let best = -1,
			reach = 12;
		rungs.forEach(({ a, b }, i) => {
			const d = Math.min(Math.hypot(x - a.x, y - a.y), Math.hypot(x - b.x, y - b.y));
			if (d < reach) {
				reach = d;
				best = i;
			}
		});
		if (best >= 0) return best;
		reach = 8;
		rungs.forEach(({ a, b }, i) => {
			const dx = b.x - a.x,
				dy = b.y - a.y;
			const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
			const d = Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
			if (d < reach) {
				reach = d;
				best = i;
			}
		});
		return best;
	};
}

export function helix47(canvas, options) {
	const { dark, events, at, sun, roll = 0, tilt = 40, selected = -1, hover = -1, signs, years } = options;
	const w = canvas.clientWidth,
		h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w > 0 && h > 0)) return () => -1;
	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const bw = Math.round(w * dpr),
		bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;

	const C = dark ? DARK : LIGHT;
	const mid = mix(C.bg0, C.bg1, 0.5);
	const g = geometry47({ width: w, height: h, events, at, sun, roll, tilt, years });
	const { scale, length, place, rungs } = g;
	const centre = place(0, 0, 0);
	const fog = (color, k) => css(mix(mid, color, clamp(k, 0.08, 1)));
	const line = (a, b, width, color, cap = 'round') => {
		ctx.lineCap = cap;
		ctx.lineWidth = width;
		ctx.strokeStyle = color;
		ctx.beginPath();
		ctx.moveTo(a.x, a.y);
		ctx.lineTo(b.x, b.y);
		ctx.stroke();
	};
	const disc = (q, r, fill, stroke, width = 1) => {
		ctx.beginPath();
		ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
		if (fill) {
			ctx.fillStyle = fill;
			ctx.fill();
		}
		if (stroke) {
			ctx.strokeStyle = stroke;
			ctx.lineWidth = width;
			ctx.stroke();
		}
	};
	const glow = (q, r, color, alpha) => {
		const grad = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
		grad.addColorStop(0, css(color, alpha));
		grad.addColorStop(0.35, css(color, alpha * 0.4));
		grad.addColorStop(1, css(color, 0));
		disc(q, r, grad);
	};
	// Brightness: a gentle fade into the future, softer far sides and tapered ends.
	const light = (x, q) => {
		const u = x / length;
		const future = 1 - 0.42 * smooth(u * 1.6);
		const end = 0.2 + 0.8 * smooth((1 - Math.abs(u)) / 0.07);
		return future * end * (0.78 - 0.22 * (q.z - place(x, 0, 0).z));
	};
	const items = [];
	const add = (z, draw) => items.push({ z, draw });

	ctx.save();
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.lineJoin = 'round';
	const back = ctx.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, Math.hypot(w, h) * 0.62);
	back.addColorStop(0, css(C.bg0));
	back.addColorStop(1, css(C.bg1));
	ctx.fillStyle = back;
	ctx.fillRect(0, 0, w, h);
	if (dark) {
		for (let i = 1; i <= 54; i++) {
			const q = { x: mod(i * 0.754878, 1) * w, y: mod(i * 0.569841, 1) * h };
			disc(q, 0.4 + mod(i * 0.37, 1) * 0.6, css(C.ink, 0.1 + mod(i * 0.61, 1) * 0.25));
		}
	}

	// Time axis with a dot at each whole year from now.
	line(place(-length, 0, 0), place(length, 0, 0), 0.7, css(C.hoop, 0.24));
	for (let y = -Math.floor(years / 2); y <= years / 2; y++) {
		disc(place(g.xOf(at + y * YEAR), 0, 0), 1.6, css(C.hoop, 0.5));
	}

	// Strands, split into short segments so the crossings sort by depth.
	const count = Math.max(2, Math.round(years * 36) * 2);
	const base = clamp(scale * 0.045, 1.5, 4.6);
	for (const side of [1, -1]) {
		const color = side > 0 ? C.sun : C.earth,
			hot = side > 0 ? C.sunHot : C.earthHot;
		let previous = null;
		for (let i = 0; i <= count; i++) {
			const jd = at + ((i / count) * 2 - 1) * g.half;
			const x = g.xOf(jd),
				q = place(x, g.lonAt(jd), side),
				a = previous;
			previous = q;
			if (!a) continue;
			add((a.z + q.z) / 2, () => {
				const k = light(x, q),
					width = (base * (a.p + q.p)) / 2;
				line(a, q, width * 5, css(color, 0.1 * k), 'butt');
				line(a, q, width * 2, css(mid, 0.6), 'butt');
				line(a, q, width, fog(color, k));
				if (k > 0.45) line(a, q, width * 0.36, fog(hot, k + 0.1));
			});
		}
	}

	// Rungs: a bright disc marks a full Moon, a dark ringed disc a new Moon.
	const near = place(-length, 0, 0),
		far = place(length, 0, 0);
	const spacing = Math.hypot(far.x - near.x, far.y - near.y) / Math.max(1, events.length);
	const fine = clamp(spacing * 0.16, 0.65, 1.7),
		dot = clamp(spacing * 0.34, 1.5, 4.2);
	const moonBead = (q, r, full, color, k) => {
		if (full) {
			disc(q, r * 2.1, css(color, 0.16 * k));
			disc(q, r, fog(mix(color, dark ? [255, 255, 255] : C.bg0, 0.62), k), fog(color, k), Math.max(0.7, r * 0.3));
		} else {
			disc(q, r, css(mix(C.bg1, C.ink, dark ? 0 : 0.8)), fog(color, k), Math.max(0.8, r * 0.38));
		}
	};
	rungs.forEach((r, i) => {
		const color = C.elements[r.sign % 4],
			lon = events[i].lon;
		const points = [1, 0.5, 0, -0.5, -1].map((radius) => place(r.x, lon, radius));
		for (let j = 0; j < 4; j++) {
			const a = points[j],
				b = points[j + 1];
			add((a.z + b.z) / 2, () => {
				const k = light(r.x, j < 2 ? a : b);
				line(a, b, fine * 3.4, css(color, 0.12 * k), 'butt');
				line(a, b, fine * a.p, fog(color, k + 0.08));
			});
		}
		add(r.plain.z - 0.08, () => disc(r.plain, dot * 0.42 * r.plain.p, fog(color, light(r.x, r.plain))));
		add(r.moon.z - 0.1, () => moonBead(r.moon, dot * r.moon.p, events[i].full, color, light(r.x, r.moon) + 0.1));
	});

	// Zodiac hoop at the current instant.
	const inner = 1.22;
	const poly = (points) => {
		ctx.beginPath();
		points.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
		ctx.closePath();
	};
	poly(Array.from({ length: 72 }, (_, i) => place(0, i * 5, inner)));
	ctx.fillStyle = css(C.hoop, dark ? 0.06 : 0.08);
	ctx.fill();
	for (let deg = 0; deg < 360; deg += 5) {
		const a = place(0, deg, inner),
			b = place(0, deg + 5, inner);
		const c = place(0, deg + 5, RIM),
			d = place(0, deg, RIM);
		add((a.z + c.z) / 2, () => {
			const k = 0.84 - 0.12 * (a.z - centre.z);
			poly([a, b, c, d]);
			ctx.fillStyle = css(mid, 0.62);
			ctx.fill();
			ctx.fillStyle = css(C.elements[Math.floor(deg / 30) % 4], dark ? 0.15 : 0.13);
			ctx.fill();
			line(a, b, 1, fog(C.hoop, k));
			line(d, c, 1.6, fog(C.hoop, k));
			if (deg % 30 === 0) line(a, d, 1, fog(C.hoop, k));
			else if (deg % 10 === 0) line(place(0, deg, RIM - 0.06), d, 0.7, fog(C.hoop, k * 0.8));
		});
	}

	// Current Sun and Earth, joined by the line of sight.
	const sunAt = place(0, sun),
		earthAt = place(0, sun, -1);
	const bead = clamp(scale * 0.1, 4.5, 11);
	add(centre.z, () => {
		line(place(0, sun, inner), place(0, sun, -inner), 1.1, css(C.hoop, 0.75));
	});
	add(sunAt.z - 0.16, () => {
		glow(sunAt, bead * 4, C.sun, dark ? 0.75 : 0.5);
		const grad = ctx.createRadialGradient(sunAt.x, sunAt.y, 0, sunAt.x, sunAt.y, bead);
		grad.addColorStop(0, css(C.sunHot));
		grad.addColorStop(1, css(C.sun));
		disc(sunAt, bead, grad, css(C.hoop), 1);
	});
	add(earthAt.z - 0.16, () => {
		const r = bead * 0.8,
			span = Math.hypot(sunAt.x - earthAt.x, sunAt.y - earthAt.y) || 1;
		const lx = earthAt.x + ((sunAt.x - earthAt.x) / span) * r * 0.5;
		const ly = earthAt.y + ((sunAt.y - earthAt.y) / span) * r * 0.5;
		glow(earthAt, r * 3, C.earth, dark ? 0.5 : 0.35);
		const grad = ctx.createRadialGradient(lx, ly, 0, earthAt.x, earthAt.y, r);
		grad.addColorStop(0, css(C.earthHot));
		grad.addColorStop(0.45, css(C.earth));
		grad.addColorStop(1, css(mix(C.earth, [10, 24, 56], 0.7)));
		disc(earthAt, r, grad, css(C.earthHot, 0.7), 0.8);
	});

	items.sort((a, b) => b.z - a.z);
	for (const item of items) item.draw();

	// The current sign is placed first. Labels that would collide are left out.
	const size = clamp(scale * 0.13, 7.5, 12),
		current = Math.floor(mod(sun, 360) / 30) % 12;
	const taken = [];
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	for (let n = 0; n < 12; n++) {
		const i = (current + n) % 12,
			name = String(signs?.[i] ?? '');
		const text = n === 0 && scale > 80 ? name : name.slice(0, 3);
		if (!text) continue;
		ctx.font = `${n === 0 ? 700 : 500} ${size.toFixed(1)}px system-ui, sans-serif`;
		const q = place(0, i * 30 + 15, (inner + RIM) / 2),
			tw = ctx.measureText(text).width;
		const x = clamp(q.x, tw / 2 + 3, Math.max(tw / 2 + 3, w - tw / 2 - 3));
		if (taken.some((t) => Math.abs(t.x - x) < (t.w + tw) / 2 + 3 && Math.abs(t.y - q.y) < size * 1.1)) continue;
		taken.push({ x, y: q.y, w: tw });
		ctx.lineWidth = 3;
		ctx.strokeStyle = css(mid, 0.85);
		ctx.strokeText(text, x, q.y);
		ctx.fillStyle = css(n === 0 ? C.ink : mix(C.ink, C.hoop, 0.45));
		ctx.fillText(text, x, q.y);
	}

	// Active rungs stay readable above everything else.
	for (const i of hover === selected ? [selected] : [hover, selected]) {
		const r = rungs[i];
		if (!r) continue;
		const color = C.elements[r.sign % 4],
			strong = i === selected,
			size2 = Math.max(dot * 1.35, strong ? 5.5 : 4.5);
		line(r.a, r.b, strong ? 8 : 6, css(color, 0.2));
		line(r.a, r.b, strong ? 2.6 : 1.9, css(color));
		glow(r.moon, size2 * 3.2, color, strong ? 0.7 : 0.45);
		disc(r.plain, size2 * 0.5, css(color));
		moonBead(r.moon, size2, events[i].full, color, 1);
		if (strong) disc(r.moon, size2 + 4, null, css(C.ink, 0.9), 1.2);
	}
	ctx.restore();
	return hitTester(rungs);
}
