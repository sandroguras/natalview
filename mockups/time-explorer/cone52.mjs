// cone52.mjs
// Past light cone: the observer is the apex, light travel time runs down the shell to the zodiac.
// 0° Aries sits at the left when roll is 0 and longitude runs counterclockwise seen from above.
// Beads lie on the cone itself, so ecliptic latitude does not affect their placement.
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const BAND = 1.2;
const SIZES = [1.5, 1, 0.72, 0.95, 0.85, 1.4, 1.15, 1.05, 1.05, 0.65];
const SYMBOLS = '"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols",serif';
const SANS = 'system-ui,-apple-system,"Segoe UI",sans-serif';
const DARK = {
	sky: ['#1b2652', '#0c132e', '#060a1a'],
	ink: '#f5e9c8',
	soft: '#c9bc98',
	gold: '#e9c46a',
	hoop: '#ffe0a0',
	mesh: '#a99cff',
	violet: '142,116,255',
	halo: '#0a1028',
	panel: 'rgba(11,17,42,.94)',
	disk: 'rgba(38,48,98,.72)',
	alt: 'rgba(233,196,106,.10)',
	edge: '#6f5a2c'
};
const LIGHT = {
	sky: ['#fffefa', '#f8f0e0', '#ebdfc7'],
	ink: '#38281a',
	soft: '#735c43',
	gold: '#94651f',
	hoop: '#a06c22',
	mesh: '#75609f',
	violet: '108,80,186',
	halo: '#fbf5e8',
	panel: 'rgba(255,252,244,.96)',
	disk: 'rgba(233,217,186,.78)',
	alt: 'rgba(148,101,31,.11)',
	edge: '#c6a670'
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const finite = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const symbol = (s) => String(s ?? '').replace(/[\uFE0E\uFE0F]/g, '') + '\uFE0E';

/** Pure geometry in CSS pixels, shared by drawing, hit testing and tests. */
export function layout52(W, H, { planets = [], roll = 0, tilt = 22, linear = false } = {}) {
	const elevation = clamp(finite(tilt, 22), 15, 80) * RAD;
	const sin = Math.sin(elevation);
	const cos = Math.cos(elevation);
	const turn = finite(roll, 0);

	// Proportions come from the reference tilt, so the solid stays rigid while it is tilted.
	const avail = Math.max(60, H - 60);
	const wide = Math.max(20, (W - 16) / 2 / BAND);
	const ratio = clamp((avail / wide - BAND * Math.sin(22 * RAD)) / Math.cos(22 * RAD), 1.15, 1.7);
	const lift = Math.max(ratio * cos, BAND * sin);
	const R = Math.min(wide, avail / (lift + BAND * sin));
	const h = R * ratio * cos;
	const b = R * sin;
	const cx = W / 2;
	const cy = 44 + (avail - R * (lift + BAND * sin)) / 2 + R * lift;
	const apexY = cy - h;
	const tangent = h > b ? Math.asin(b / h) : Math.PI / 2;

	const seconds = planets.map((p) => clamp(finite(p.seconds, 1), 1, 30000));
	const reach = Math.max(1, Math.ceil((Math.max(1, ...seconds) * 1.06) / 3600)) * 3600;
	const depth = (s) => (linear ? s / reach : Math.log1p(s) / Math.log1p(reach));
	const angle = (lon) => (180 + lon + turn) * RAD;
	const project = (lon, f, radial = f) => {
		const a = angle(lon);
		return { x: cx + R * radial * Math.cos(a), y: apexY + h * f - b * radial * Math.sin(a) };
	};

	const steps = linear
		? Array.from({ length: reach / 3600 }, (_, i) => (i + 1) * 3600)
		: [1, 10, 60, 600, 3600, reach].filter((s, i, all) => all.indexOf(s) === i);
	const hoops = steps.map((s) => {
		const f = depth(s);
		const text = s < 60 ? `${s} s` : s < 3600 ? `${s / 60} min` : `${s / 3600} h`;
		return { f, text, x: cx + f * R + 6, y: apexY + f * h, labelled: f > 0.12 && f < 0.999 };
	});

	const unit = clamp(R * 0.043, 4, 11);
	const beads = planets.map((p, i) => {
		const lon = finite(p.lon, 0);
		const f = depth(seconds[i]);
		const s = Math.sin(angle(lon));
		return {
			i,
			lon,
			f,
			...project(lon, f),
			r: unit * (SIZES[i] ?? 1),
			front: s * h < b,
			near: -s * f * R * cos + (1 - f) * R * ratio * sin
		};
	});

	// Glyphs start outside their beads, then relax apart in a fixed number of passes.
	const g = clamp(R * 0.12, 12, 22);
	const glyphs = beads.map((bead) => {
		const a = angle(bead.lon);
		const dx = Math.cos(a);
		const dy = -Math.sin(a) * Math.max(sin, 0.5);
		const len = Math.hypot(dx, dy) || 1;
		const reachOut = bead.r + g * 0.95;
		const x = bead.x + (dx / len) * reachOut;
		const y = bead.y + (dy / len) * reachOut;
		return { i: bead.i, x, y, homeX: x, homeY: y };
	});
	const observer = { x: cx - 56, y: apexY - 41, w: 112, h: 31 };
	const blocks = [
		observer,
		...hoops.filter((o) => o.labelled).map((o) => ({ x: o.x - 2, y: o.y - 7, w: 36, h: 14 }))
	];
	const part = (p, qx, qy, min, share, seed) => {
		let dx = p.x - qx;
		let dy = p.y - qy;
		const d = Math.hypot(dx, dy);
		if (d >= min) return [0, 0];
		if (d < 0.001) {
			dx = Math.cos(seed * 2.4);
			dy = Math.sin(seed * 2.4);
			return [dx * min * share, dy * min * share];
		}
		return [(dx / d) * (min - d) * share, (dy / d) * (min - d) * share];
	};
	for (let pass = 0; pass < 160; pass++) {
		for (const p of glyphs) {
			if (pass < 110) {
				p.x += (p.homeX - p.x) * 0.04;
				p.y += (p.homeY - p.y) * 0.04;
			}
			for (const q of beads) {
				const [dx, dy] = part(p, q.x, q.y, q.r + g * 0.65, 0.7, p.i + 1);
				p.x += dx;
				p.y += dy;
			}
			for (const o of blocks) {
				const pad = g * 0.5;
				const left = p.x - (o.x - pad);
				const right = o.x + o.w + pad - p.x;
				const up = p.y - (o.y - pad);
				const down = o.y + o.h + pad - p.y;
				const least = Math.min(left, right, up, down);
				if (least <= 0) continue;
				if (least === left) p.x -= left;
				else if (least === right) p.x += right;
				else if (least === up) p.y -= up;
				else p.y += down;
			}
			for (const q of glyphs) {
				if (q.i <= p.i) continue;
				const [dx, dy] = part(p, q.x, q.y, g * 1.25, 0.5, p.i + q.i + 1);
				p.x += dx;
				p.y += dy;
				q.x -= dx;
				q.y -= dy;
			}
			p.x = clamp(p.x, g * 0.7, W - g * 0.7);
			p.y = clamp(p.y, g * 0.7, H - g * 0.7);
		}
	}
	return {
		W,
		H,
		R,
		h,
		b,
		cx,
		cy,
		apexY,
		tangent,
		reach,
		g,
		sin,
		depth,
		angle,
		project,
		hoops,
		beads,
		glyphs,
		observer
	};
}

/** Draws the cone and returns hit(x, y): planet index in CSS coordinates, or -1. */
export function cone52(canvas, options = {}) {
	const {
		dark = false,
		planets = [],
		signs = [],
		roll = 0,
		tilt = 22,
		selected = -1,
		hover = -1,
		linear = false,
		clock = ''
	} = options;
	const W = canvas.clientWidth;
	const H = canvas.clientHeight;
	const ctx = W > 0 && H > 0 ? canvas.getContext('2d') : null;
	if (!ctx) return () => -1;

	const dpr = clamp(finite(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(W * dpr);
	const bh = Math.round(H * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;

	const c = dark ? DARK : LIGHT;
	const L = layout52(W, H, { planets, roll, tilt, linear });
	const { R, h, b, cx, cy, apexY, tangent, g } = L;
	const small = clamp(W / 48, 10, 13);
	const chosen = L.beads[selected] ? selected : -1;
	const active = (i) => i === chosen || i === hover;

	const line = (x1, y1, x2, y2, color, width, alpha = 1) => {
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.beginPath();
		ctx.moveTo(x1, y1);
		ctx.lineTo(x2, y2);
		ctx.stroke();
	};
	const oval = (y, rx, ry, from, to, color, width, alpha = 1) => {
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.beginPath();
		ctx.ellipse(cx, y, rx, ry, 0, from, to);
		ctx.stroke();
	};
	const disc = (x, y, r, fill, alpha = 1) => {
		ctx.globalAlpha = alpha;
		ctx.fillStyle = fill;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		ctx.fill();
	};
	const text = (value, x, y, font, fill, align = 'center', alpha = 1) => {
		ctx.globalAlpha = alpha;
		ctx.font = font;
		ctx.textAlign = align;
		ctx.textBaseline = 'middle';
		ctx.lineJoin = 'round';
		ctx.lineWidth = 3.5;
		ctx.strokeStyle = c.halo;
		ctx.strokeText(value, x, y);
		ctx.fillStyle = fill;
		ctx.fillText(value, x, y);
	};
	const glow = (color, blur) => {
		ctx.shadowColor = color;
		ctx.shadowBlur = blur * dpr; // shadows ignore the canvas transform
	};
	const noGlow = () => {
		ctx.shadowColor = 'transparent';
		ctx.shadowBlur = 0;
	};

	ctx.save();
	ctx.setTransform(bw / W, 0, 0, bh / H, 0, 0);
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'source-over';
	ctx.setLineDash([]);
	noGlow();
	ctx.clearRect(0, 0, W, H);
	paintSky();
	paintZodiac();
	paintShell(false);
	paintMesh(false);
	paintRays(false);
	paintShell(true);
	paintMesh(true);
	paintRays(true);
	paintSigns();
	paintObserver();
	paintHoopLabels();
	const order = [...L.beads].sort(
		(p, q) => Number(active(p.i)) - Number(active(q.i)) || p.near - q.near || p.i - q.i
	);
	order.forEach(paintBead);
	paintGlyphs();
	paintPills();
	ctx.restore();

	function paintSky() {
		const sky = ctx.createRadialGradient(cx, H * 0.4, 0, cx, H * 0.5, Math.hypot(W, H) * 0.6);
		c.sky.forEach((color, i) => sky.addColorStop(i / 2, color));
		ctx.fillStyle = sky;
		ctx.fillRect(0, 0, W, H);
		if (!dark) return;
		let seed = 5252;
		const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		const count = Math.round((W * H) / 4500);
		for (let i = 0; i < count; i++) {
			disc(next() * W, next() * H, 0.35 + next() * 0.7, '#dfe5ff', 0.15 + next() * 0.45);
		}
	}

	function paintZodiac() {
		const outer = R * BAND;
		const flat = b * BAND;
		oval(cy + 4, outer, flat, 0, Math.PI, c.edge, 6, 0.55);
		ctx.globalAlpha = 1;
		ctx.fillStyle = c.disk;
		ctx.beginPath();
		ctx.ellipse(cx, cy, outer, flat, 0, 0, TAU);
		ctx.fill();
		for (let i = 0; i < 12; i++) {
			const from = L.angle(i * 30);
			const to = L.angle(i * 30 + 30);
			if (i % 2 === 0) {
				ctx.globalAlpha = 1;
				ctx.fillStyle = c.alt;
				ctx.beginPath();
				ctx.ellipse(cx, cy, outer, flat, 0, -from, -to, true);
				ctx.ellipse(cx, cy, R, b, 0, -to, -from, false);
				ctx.closePath();
				ctx.fill();
			}
			const inner = L.project(i * 30, 1, 1);
			const rim = L.project(i * 30, 1, BAND);
			line(inner.x, inner.y, rim.x, rim.y, c.gold, 1, 0.75);
			line(cx, cy, inner.x, inner.y, c.gold, 0.6, 0.16);
			for (let d = 5; d < 30; d += 5) {
				const p = L.project(i * 30 + d, 1, 1);
				const q = L.project(i * 30 + d, 1, d % 10 ? 1.025 : 1.045);
				line(p.x, p.y, q.x, q.y, c.gold, 0.7, 0.6);
			}
		}
		oval(cy, outer, flat, 0, TAU, c.gold, 1.4, 0.9);
		oval(cy, R, b, 0, TAU, c.gold, 1, 0.75);
	}

	function paintShell(front) {
		const shade = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
		const stops = front
			? [
					[0, 0.3],
					[0.28, 0.08],
					[0.45, 0.03],
					[0.72, 0.13],
					[1, 0.36]
				]
			: [
					[0, 0.24],
					[0.5, 0.36],
					[1, 0.2]
				];
		for (const [at, alpha] of stops) shade.addColorStop(at, `rgba(${c.violet},${alpha})`);
		ctx.beginPath();
		ctx.moveTo(cx, apexY);
		ctx.ellipse(cx, cy, R, b, 0, -tangent, Math.PI + tangent);
		ctx.closePath();
		ctx.globalAlpha = 1;
		ctx.fillStyle = shade;
		ctx.fill();
		if (!front) return;
		const bloom = ctx.createRadialGradient(cx, apexY, 0, cx, apexY, R * 1.1);
		bloom.addColorStop(0, dark ? 'rgba(255,224,160,.42)' : 'rgba(255,214,130,.5)');
		bloom.addColorStop(0.35, `rgba(${c.violet},.13)`);
		bloom.addColorStop(1, `rgba(${c.violet},0)`);
		ctx.fillStyle = bloom;
		ctx.fill();
	}

	function paintMesh(front) {
		const from = front ? -tangent : Math.PI + tangent;
		const to = front ? Math.PI + tangent : TAU - tangent;
		const fade = front ? 1 : 0.5;
		for (let i = 0; i < 48; i++) {
			const lon = i * 7.5;
			if (Math.sin(L.angle(lon)) * h < b !== front) continue;
			const p = L.project(lon, 1);
			line(cx, apexY, p.x, p.y, c.mesh, 0.6, 0.23 * fade);
		}
		if (to - from < 0.001) return;
		for (let i = 1; i < 18; i++) {
			const f = i / 18;
			oval(apexY + h * f, R * f, b * f, from, to, c.mesh, 0.5, 0.2 * fade);
		}
		for (const { f } of L.hoops) {
			const y = apexY + h * f;
			oval(y, R * f, b * f, from, to, c.hoop, 5, 0.12 * fade);
			oval(y, R * f, b * f, from, to, c.hoop, 1.2, 0.85 * fade);
		}
	}

	function paintRays(front) {
		for (const bead of L.beads) {
			if (bead.front !== front) continue;
			const on = active(bead.i);
			const color = planets[bead.i].color;
			const base = L.project(bead.lon, 1);
			const strength = on ? 1 : front ? 0.72 : 0.5;
			ctx.lineCap = 'round';
			line(cx, apexY, bead.x, bead.y, color, on ? 8 : 4.5, 0.17 * strength);
			glow(color, on ? 10 : 4);
			line(cx, apexY, bead.x, bead.y, color, on ? 2.4 : 1.3, strength);
			noGlow();
			ctx.setLineDash(on ? [5, 4] : [2, 4]);
			line(bead.x, bead.y, base.x, base.y, color, on ? 1.5 : 0.9, on ? 0.9 : 0.45);
			ctx.setLineDash([]);
			ctx.lineCap = 'butt';
			disc(base.x, base.y, on ? 4 : 2.5, c.halo, 1);
			disc(base.x, base.y, on ? 3 : 1.7, color, 1);
		}
	}

	function paintSigns() {
		const size = clamp(R * 0.1, 11, 21);
		signs.slice(0, 12).forEach((sign, i) => {
			const lon = i * 30 + 15;
			const p = L.project(lon, 1, 1.105);
			const back = Math.sin(L.angle(lon)) > 0;
			text(symbol(sign), p.x, p.y, `${size}px ${SYMBOLS}`, c.gold, 'center', back ? 0.72 : 1);
		});
	}

	function paintObserver() {
		glow(c.gold, 14);
		disc(cx, apexY, 4.5, c.gold);
		noGlow();
		disc(cx, apexY, 2, dark ? '#fffdf2' : '#fff8df');
		ctx.globalAlpha = 0.8;
		ctx.strokeStyle = c.gold;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(cx, apexY, 8, 0, TAU);
		ctx.stroke();
		text('Observer', cx, apexY - 33, `600 ${small}px ${SANS}`, c.ink);
		if (clock) text(`${clock} UTC`, cx, apexY - 19, `${small}px ${SANS}`, c.soft);
	}

	function paintHoopLabels() {
		for (const hoop of L.hoops) {
			if (hoop.labelled) text(hoop.text, hoop.x, hoop.y, `${small - 1}px ${SANS}`, c.soft, 'left');
		}
	}

	function paintBead(bead) {
		const { i, x, y, r } = bead;
		const { color } = planets[i];
		const on = active(i);
		const ring = (from, to) => {
			ctx.globalAlpha = 1;
			ctx.strokeStyle = color;
			ctx.lineWidth = Math.max(1.3, r * 0.24);
			ctx.beginPath();
			ctx.ellipse(x, y, r * 1.9, r * 0.6, -0.32, from, to);
			ctx.stroke();
		};
		if (i === 0) {
			disc(x, y, r * 2.3, color, 0.13);
			disc(x, y, r * 1.65, color, 0.2);
			for (let k = 0; k < 16; k++) {
				const a = (k * TAU) / 16;
				const far = r * (k % 2 ? 1.75 : 2.15);
				line(
					x + Math.cos(a) * r * 1.3,
					y + Math.sin(a) * r * 1.3,
					x + Math.cos(a) * far,
					y + Math.sin(a) * far,
					color,
					1,
					0.75
				);
			}
		}
		if (i === 6) ring(Math.PI, TAU);
		glow(color, on ? 20 : 11);
		disc(x, y, r, color);
		noGlow();
		if (i === 1) {
			disc(x, y, r, dark ? '#263052' : '#6d6678', 0.88);
			ctx.globalAlpha = 1;
			ctx.fillStyle = dark ? '#f6f3e6' : '#fffaf0';
			ctx.beginPath();
			ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2);
			ctx.ellipse(x, y, r * 0.42, r, 0, Math.PI / 2, -Math.PI / 2, true);
			ctx.closePath();
			ctx.fill();
		} else {
			const shade = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.05, x, y, r);
			shade.addColorStop(0, 'rgba(255,255,255,.9)');
			shade.addColorStop(0.35, 'rgba(255,255,255,.18)');
			shade.addColorStop(0.62, 'rgba(10,8,30,.05)');
			shade.addColorStop(1, i === 0 ? 'rgba(150,60,0,.25)' : 'rgba(10,8,30,.62)');
			disc(x, y, r, shade);
		}
		if (i === 5) {
			for (const k of [-0.32, 0.12, 0.45]) {
				const half = r * Math.sqrt(1 - k * k) * 0.94;
				line(x - half, y + k * r, x + half, y + k * r, '#5b321c', r * 0.13, 0.42);
			}
		}
		if (i === 6) ring(0, Math.PI);
		ctx.globalAlpha = on ? 1 : 0.45;
		ctx.strokeStyle = on ? c.ink : color;
		ctx.lineWidth = on ? 1.6 : 0.7;
		ctx.beginPath();
		ctx.arc(x, y, on ? r + 4.5 : r, 0, TAU);
		ctx.stroke();
	}

	function paintGlyphs() {
		for (const p of L.glyphs) {
			const bead = L.beads[p.i];
			const { color, glyph } = planets[p.i];
			const on = active(p.i);
			const dx = p.x - bead.x;
			const dy = p.y - bead.y;
			const d = Math.hypot(dx, dy);
			if (d > bead.r + g * 1.15) {
				const start = (bead.r + 2) / d;
				const end = (d - g * 0.6) / d;
				line(bead.x + dx * start, bead.y + dy * start, bead.x + dx * end, bead.y + dy * end, color, 0.8, 0.65);
			}
			if (on) {
				disc(p.x, p.y, g * 0.68, c.panel);
				ctx.strokeStyle = color;
				ctx.lineWidth = p.i === chosen ? 1.6 : 1;
				ctx.stroke();
			}
			text(symbol(glyph), p.x, p.y, `${on ? '700 ' : ''}${g}px ${SYMBOLS}`, color);
		}
	}

	function paintPills() {
		const wanted = [chosen, hover].filter((i, at, all) => L.beads[i] && all.indexOf(i) === at);
		const boxes = [L.observer];
		for (const i of wanted) {
			const bead = L.beads[i];
			const planet = planets[i];
			const title = String(planet.name ?? '');
			const detail = `departed ${planet.clock ?? ''} UTC`;
			ctx.font = `600 ${small + 1}px ${SANS}`;
			const titleWidth = ctx.measureText(title).width;
			ctx.font = `${small}px ${SANS}`;
			const w = Math.min(W - 8, Math.max(titleWidth, ctx.measureText(detail).width) + 20);
			const tall = small * 2 + 16;
			const box = placePill(bead, w, tall, boxes);
			boxes.push(box);
			const px = clamp(bead.x, box.x, box.x + w);
			const py = clamp(bead.y, box.y, box.y + tall);
			line(bead.x, bead.y, px, py, planet.color, 1, 0.85);
			ctx.beginPath();
			roundedBox(box.x, box.y, w, tall, 7);
			ctx.globalAlpha = 1;
			ctx.fillStyle = c.panel;
			ctx.fill();
			ctx.strokeStyle = planet.color;
			ctx.lineWidth = i === chosen ? 1.5 : 0.9;
			ctx.stroke();
			const mid = box.x + w / 2;
			text(title, mid, box.y + 7 + small / 2, `600 ${small + 1}px ${SANS}`, c.ink);
			text(detail, mid, box.y + tall - 6 - small / 2, `${small}px ${SANS}`, c.soft);
		}
	}

	// Scan a fixed grid for the closest spot that covers the fewest beads, glyphs and labels.
	function placePill(bead, w, tall, boxes) {
		let best = null;
		const circles = [
			...L.beads.map((q) => ({ x: q.x, y: q.y, r: q.r + 4 })),
			...L.glyphs.map((q) => ({ x: q.x, y: q.y, r: g * 0.65 + 2 }))
		];
		for (let row = 0; row <= 24; row++) {
			for (let col = 0; col <= 14; col++) {
				const x = 4 + ((W - w - 8) * col) / 14;
				const y = 4 + ((H - tall - 8) * row) / 24;
				let score = Math.hypot(x + w / 2 - bead.x, y + tall / 2 - bead.y);
				for (const q of circles) {
					const dx = q.x - clamp(q.x, x, x + w);
					const dy = q.y - clamp(q.y, y, y + tall);
					if (Math.hypot(dx, dy) < q.r) score += 350;
				}
				for (const o of boxes) {
					if (x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + tall > o.y) score += 900;
				}
				if (!best || score < best.score) best = { x, y, w, h: tall, score };
			}
		}
		return best;
	}

	function roundedBox(x, y, w, tall, r) {
		ctx.moveTo(x + r, y);
		ctx.arcTo(x + w, y, x + w, y + tall, r);
		ctx.arcTo(x + w, y + tall, x, y + tall, r);
		ctx.arcTo(x, y + tall, x, y, r);
		ctx.arcTo(x, y, x + w, y, r);
		ctx.closePath();
	}

	return (x, y) => {
		let found = -1;
		let nearest = Infinity;
		for (const target of [...order, ...L.glyphs]) {
			const d = Math.hypot(x - target.x, y - target.y);
			if (d <= Math.max(22, (target.r ?? 0) + 6) && d <= nearest) {
				found = target.i;
				nearest = d;
			}
		}
		return found;
	};
}
