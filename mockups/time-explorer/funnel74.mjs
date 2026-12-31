// funnel74.mjs: NatalView V74 celestial funnel renderer (Canvas 2D, no imports)
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const RIM = 1.2;
const CAMERA = 7;
const SIZE = [0.058, 0.064, 0.078, 0.046, 0.082, 0.052, 0.036, 0.044, 0.072, 0.058];
const MIN_SIZE = [6, 6, 7, 5, 7.5, 5.5, 4.5, 5, 7, 6];
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const mod = (v, n) => ((v % n) + n) % n;
const str = (v) => String(v ?? '');
const profile = (t) => 0.055 + 0.945 * Math.pow(1 - clamp(t, 0, 1), 1.35);

/** Pure geometry: projection, traveler path, body discs and hit testing, all in CSS pixels. */
export function layout74(w, h, { roll = -30, tilt = 24, zoom = 1, levels = [] } = {}) {
	const elevation = clamp(num(tilt, 24), 8, 48) * RAD;
	const spin = num(roll, -30);
	const scale = clamp(num(zoom, 1), 0.65, 2);
	const sn = Math.sin(elevation);
	const cs = Math.cos(elevation);
	// Tall screens get a deeper funnel, wide screens a shallower one.
	const Y = clamp(((h / w) * 2.4 - 1.2 * sn) / (2 * cs), 1, 1.5);

	const unit = (r, deg, y) => {
		const a = (deg + spin) * RAD;
		const away = r * Math.sin(a);
		const near = y * sn - away * cs;
		const f = CAMERA / (CAMERA - near);
		return { x: r * Math.cos(a) * f, y: -(y * cs + away * sn) * f, f, near, away };
	};

	// Fit the whole crown and Earth; sampling is independent of roll so the view stays steady.
	const edge = [unit(0, 0, -Y - 0.12)];
	for (let d = 0; d < 360; d += 5) edge.push(unit(RIM, d - spin, Y), unit(RIM, d - spin, Y - 0.05));
	const xs = edge.map((p) => p.x);
	const ys = edge.map((p) => p.y);
	const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
	const padX = clamp(w * 0.035, 8, 30);
	const padY = clamp(h * 0.06, 16, 44);
	const fit = Math.min((w - 2 * padX) / (x1 - x0), (h - 2 * padY) / (y1 - y0));
	const k = Math.max(1, fit) * scale;

	const project = (r, deg, y) => {
		const q = unit(r, deg, y);
		q.x = w / 2 + (q.x - (x0 + x1) / 2) * k;
		q.y = h / 2 + (q.y - (y0 + y1) / 2) * k;
		return q;
	};

	// Unwrapped longitudes: every step turns the same way, so the descent is one helix.
	const turn = [num(levels[0]?.lon, 90)];
	for (let i = 1; i < 8; i++) {
		let step = mod(num(levels[i]?.lon, 0) - turn[i - 1], 360);
		if (step < 50) step += 360;
		turn.push(turn[i - 1] + step);
	}
	turn.push(turn[7] + 300);
	const exit = num(levels[9]?.lon, 270);

	const at = (progress) => {
		const p = clamp(num(progress, 0), 0, 9);
		const i = Math.min(8, Math.floor(p));
		const u = p - i;
		if (i === 8) {
			const r = profile(1 - u) * Math.min(1, u * 5) * (0.84 + 0.16 * u);
			return project(r, exit - 540 * (1 - u), Y * (2 * u - 1));
		}
		const t = (i + u) / 8;
		const r = i === 7 ? profile(7 / 8) * (1 - u) : profile(t);
		return project(r, turn[i] + (turn[i + 1] - turn[i]) * u, Y * (1 - 2 * t));
	};

	const bodies = Array.from({ length: Math.min(10, levels.length) }, (_, i) => {
		const p = at(i);
		return { ...p, index: i, r: clamp(SIZE[i] * k * p.f, MIN_SIZE[i], 48) };
	});

	const hit = (x, y) => {
		if (!(x >= 0 && y >= 0 && x <= w && y <= h)) return -1;
		let best = -1;
		let bestScore = Infinity;
		for (const b of bodies) {
			const d = Math.hypot(x - b.x, y - b.y);
			// Visible discs always win over the enlarged touch area around them.
			let score = Infinity;
			if (d <= b.r) score = d / b.r;
			else if (d <= Math.max(b.r + 6, 22)) score = 1 + d - b.r;
			if (score < bestScore) {
				best = b.index;
				bestScore = score;
			}
		}
		return best;
	};

	return { w, h, k, Y, sn, spin, project, at, bodies, hit };
}

function palette(dark) {
	const ink = dark ? '236,200,124' : '132,86,30';
	return {
		dark,
		gold: (a) => `rgba(${ink},${a})`,
		text: dark ? '#fff3d6' : '#3b2611',
		soft: dark ? '#d2c6e6' : '#765735',
		bright: dark ? '#fff0bd' : '#b06f10',
		rise: dark ? 'rgba(188,206,255,' : 'rgba(92,82,142,',
		halo: dark ? 'rgba(6,8,28,.88)' : 'rgba(255,249,234,.92)',
		panel: dark ? 'rgba(12,15,44,.93)' : 'rgba(255,250,238,.95)'
	};
}

function disc(c, x, y, r) {
	c.beginPath();
	c.arc(x, y, Math.max(0, r), 0, TAU);
}

function glow(c, x, y, r, color, alpha) {
	c.save();
	c.fillStyle = color;
	c.globalAlpha = alpha / 6;
	for (let i = 1; i <= 7; i++) {
		disc(c, x, y, (r * i) / 7);
		c.fill();
	}
	c.restore();
}

function background(c, w, h, pal) {
	const sky = c.createLinearGradient(0, 0, w * 0.25, h);
	const stops = pal.dark ? ['#040615', '#0d1238', '#070a20'] : ['#fffaf0', '#f5e8cc', '#e9d5ae'];
	stops.forEach((color, i) => sky.addColorStop(i / 2, color));
	c.fillStyle = sky;
	c.fillRect(0, 0, w, h);
	const clouds = pal.dark
		? [
				[0.2, 0.25, '92,76,190', 0.24],
				[0.82, 0.62, '40,92,170', 0.2],
				[0.5, 0.45, '214,160,92', 0.1]
			]
		: [
				[0.2, 0.2, '255,255,255', 0.8],
				[0.82, 0.65, '206,150,72', 0.17],
				[0.5, 0.4, '255,238,190', 0.6]
			];
	for (const [x, y, rgb, a] of clouds) {
		const g = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, Math.max(w, h) * 0.55);
		g.addColorStop(0, `rgba(${rgb},${a})`);
		g.addColorStop(1, `rgba(${rgb},0)`);
		c.fillStyle = g;
		c.fillRect(0, 0, w, h);
	}
	let seed = 7411;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	const count = Math.round(clamp((w * h) / 1500, 70, 420));
	for (let i = 0; i < count; i++) {
		const x = random() * w;
		const y = random() * h;
		const m = Math.pow(random(), 5);
		const size = 0.5 + m * 1.7;
		const a = (pal.dark ? 0.28 : 0.13) + m * 0.55;
		c.fillStyle = pal.dark ? `rgba(${i % 5 ? '220,228,255' : '255,220,166'},${a})` : pal.gold(a);
		c.fillRect(x - size / 2, y - size / 2, size, size);
		if (m > 0.6) {
			c.fillRect(x - size * 2.4, y - 0.25, size * 4.8, 0.5);
			c.fillRect(x - 0.25, y - size * 2.4, 0.5, size * 4.8);
		}
	}
}

function ring(c, L, r, y, from = 0, to = 360, move = true) {
	const steps = Math.max(8, Math.ceil(Math.abs(to - from) / 5));
	for (let i = 0; i <= steps; i++) {
		const p = L.project(r, from + ((to - from) * i) / steps - L.spin, y);
		if (i === 0 && move) c.moveTo(p.x, p.y);
		else c.lineTo(p.x, p.y);
	}
}

function mesh(c, L, pal, levels, active) {
	const { Y, project, spin } = L;
	// Soft volume of light inside the funnel silhouette.
	const top = project(0, 0, Y);
	const low = project(0, 0, -Y);
	const light = c.createLinearGradient(0, top.y, 0, low.y);
	light.addColorStop(0, pal.gold(0.02));
	light.addColorStop(0.65, pal.gold(0.09));
	light.addColorStop(1, pal.gold(0.28));
	c.fillStyle = light;
	c.beginPath();
	for (let i = 0; i <= 80; i++) {
		const right = i <= 40;
		const t = (right ? i : 80 - i) / 40;
		const p = project(profile(t), (right ? 0 : 180) - spin, Y * (1 - 2 * t));
		if (i === 0) c.moveTo(p.x, p.y);
		else c.lineTo(p.x, p.y);
	}
	c.closePath();
	c.fill();

	// Wires are sorted into four depth buckets: far lines are thin and pale.
	const buckets = [[], [], [], []];
	const wires = L.w < 420 ? 18 : 30;
	const steps = 34;
	for (const way of [-1, 1]) {
		for (let j = 0; j < wires; j++) {
			let last = null;
			for (let i = 0; i <= steps; i++) {
				const t = i / steps;
				const deg = (j * 360) / wires + way * t * 150;
				const p = project(profile(t), deg, Y * (1 - 2 * t));
				if (last) {
					const front = (1 - Math.sin((deg + spin) * RAD)) / 2;
					buckets[Math.min(3, Math.floor(front * 4))].push(last, p);
				}
				last = p;
			}
		}
	}
	buckets.forEach((lines, depth) => {
		c.beginPath();
		for (let i = 0; i < lines.length; i += 2) {
			c.moveTo(lines[i].x, lines[i].y);
			c.lineTo(lines[i + 1].x, lines[i + 1].y);
		}
		c.lineWidth = 0.4 + depth * 0.13;
		c.strokeStyle = pal.gold(0.1 + depth * 0.07);
		c.stroke();
	});
	for (let i = 1; i < 32; i++) {
		const t = i / 32;
		for (const back of [true, false]) {
			c.beginPath();
			ring(c, L, profile(t), Y * (1 - 2 * t), back ? 0 : 180, back ? 180 : 360);
			c.lineWidth = back ? 0.4 : 0.65;
			c.strokeStyle = pal.gold(back ? 0.1 : 0.23);
			c.stroke();
		}
	}

	// The seven planetary spheres.
	for (let i = 1; i <= 7; i++) {
		const on = active.includes(i);
		c.save();
		c.beginPath();
		ring(c, L, profile(i / 8), Y * (1 - i / 4));
		c.closePath();
		c.fillStyle = c.strokeStyle = str(levels[i]?.color) || pal.gold(1);
		c.globalAlpha = on ? 0.13 : 0.035;
		c.fill();
		c.globalAlpha = on ? 0.95 : 0.5;
		c.lineWidth = on ? 1.8 : 0.9;
		c.stroke();
		c.restore();
	}
}

function crown(c, L, pal, signs) {
	const { Y, project, spin, k } = L;
	// Front thickness of the crown.
	c.beginPath();
	ring(c, L, RIM, Y, 180, 360);
	ring(c, L, RIM, Y - 0.05, 360, 180, false);
	c.closePath();
	c.fillStyle = pal.dark ? '#59431f' : '#a97b3c';
	c.fill();

	c.beginPath();
	ring(c, L, RIM, Y);
	c.closePath();
	ring(c, L, 1.02, Y);
	c.closePath();
	const left = project(RIM, 180 - spin, Y);
	const right = project(RIM, -spin, Y);
	const metal = c.createLinearGradient(left.x, 0, right.x, 0);
	const tones = pal.dark
		? ['#29234a', '#51436a', '#312a55', '#59496a', '#29234a']
		: ['#dbb97c', '#fff0cb', '#e8ca91', '#fff3d5', '#d5b071'];
	tones.forEach((color, i) => metal.addColorStop(i / 4, color));
	c.globalAlpha = 0.9;
	c.fillStyle = metal;
	c.fill('evenodd');
	c.globalAlpha = 1;
	for (const [r, a, width] of [
		[1.02, 0.95, 1.3],
		[1.045, 0.4, 0.5],
		[RIM, 1, 1.6]
	]) {
		c.beginPath();
		ring(c, L, r, Y);
		c.closePath();
		c.strokeStyle = pal.gold(a);
		c.lineWidth = width;
		c.stroke();
	}
	c.beginPath();
	const tick = L.w < 420 ? 10 : 5;
	for (let d = 0; d < 360; d += tick) {
		const a = project(1.02, d, Y);
		const b = project(d % 30 ? 1.045 : RIM, d, Y);
		c.moveTo(a.x, a.y);
		c.lineTo(b.x, b.y);
	}
	c.lineWidth = 0.8;
	c.strokeStyle = pal.gold(0.72);
	c.stroke();

	const engraved = k * L.sn * 0.1 >= 9;
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	for (let i = 0; i < 12; i++) {
		const deg = i * 30 + 15;
		const p = project(1.122, deg, Y);
		const name = str(signs[i]);
		const glyph = String.fromCodePoint(0x2648 + i) + '\uFE0E';
		c.save();
		if (engraved) {
			// Lay each whole word on the crown plane; this keeps joined scripts intact.
			const front = Math.sin((deg + spin) * RAD) < 0 ? 1 : -1;
			const a = project(1.122, deg - 1, Y);
			const b = project(1.122, deg + 1, Y);
			const inner = project(1.112, deg, Y);
			const outer = project(1.132, deg, Y);
			c.font = `600 20px ${SERIF}`;
			const word = name || glyph;
			const em = Math.min(0.1 / 20, 0.5 / Math.max(1, c.measureText(word).width));
			const along = (front * em) / (2 * RAD * 1.122);
			const down = (front * em) / 0.02;
			c.transform(
				(b.x - a.x) * along,
				(b.y - a.y) * along,
				(outer.x - inner.x) * down,
				(outer.y - inner.y) * down,
				p.x,
				p.y
			);
			c.fillStyle = pal.dark ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.9)';
			c.fillText(word, 0.8, 1.2);
			c.fillStyle = pal.dark ? '#ffe2a0' : '#5d3910';
			c.fillText(word, 0, 0);
		} else {
			const a = project(1.122, deg - 15, Y);
			const b = project(1.122, deg + 15, Y);
			c.font = `600 10.5px ${SANS}`;
			const fits = name && c.measureText(name).width <= Math.abs(b.x - a.x) * 0.92;
			if (!fits) c.font = `600 13px ${SERIF}`;
			c.lineJoin = 'round';
			c.lineWidth = 3;
			c.strokeStyle = pal.halo;
			c.fillStyle = pal.dark ? '#ffe2a0' : '#5d3910';
			c.strokeText(fits ? name : glyph, p.x, p.y);
			c.fillText(fits ? name : glyph, p.x, p.y);
		}
		c.restore();
	}
}

function trail(c, L, pal, from, to) {
	if (to <= from) return;
	const steps = Math.max(2, Math.ceil((to - from) * 40));
	c.beginPath();
	for (let i = 0; i <= steps; i++) {
		const p = L.at(from + ((to - from) * i) / steps);
		if (i === 0) c.moveTo(p.x, p.y);
		else c.lineTo(p.x, p.y);
	}
}

function journey(c, L, pal, progress) {
	c.save();
	c.lineCap = c.lineJoin = 'round';
	c.setLineDash([2, 5]);
	c.lineWidth = 1;
	for (const [from, to] of [
		[Math.min(progress, 8), 8],
		[Math.max(progress, 8), 9]
	]) {
		if (to <= from) continue;
		trail(c, L, pal, from, to);
		c.strokeStyle = from >= 8 ? `${pal.rise}.6)` : pal.gold(0.55);
		c.stroke();
	}
	c.setLineDash([]);
	for (const [from, to] of [
		[0, Math.min(progress, 8)],
		[8, progress]
	]) {
		if (to <= from) continue;
		trail(c, L, pal, from, to);
		for (const [width, alpha] of [
			[8, 0.09],
			[4, 0.2],
			[1.8, 0.96]
		]) {
			c.lineWidth = width;
			c.strokeStyle = from >= 8 ? `${pal.rise}${alpha})` : pal.gold(alpha);
			c.stroke();
		}
	}
	c.restore();
}

function traveler(c, L, pal, progress) {
	c.save();
	c.fillStyle = pal.bright;
	for (let i = 28; i > 0; i--) {
		const p = progress - i * 0.02;
		if (p < 0) continue;
		const q = L.at(p);
		const spread = i * 0.2;
		c.globalAlpha = (1 - i / 29) * 0.85;
		disc(c, q.x + Math.sin(i * 12.99) * spread, q.y + Math.cos(i * 78.23) * spread, 0.6 + (1 - i / 29) * 1.5);
		c.fill();
	}
	c.restore();
	const p = L.at(progress);
	const s = clamp(L.k * 0.04, 7, 15);
	glow(c, p.x, p.y, s * 1.7, pal.bright, 0.5);
	c.beginPath();
	for (let i = 0; i < 16; i++) {
		const r = i % 2 ? s * 0.2 : i % 4 ? s * 0.5 : s;
		const a = (i * TAU) / 16;
		if (i === 0) c.moveTo(p.x + r, p.y);
		else c.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
	}
	c.closePath();
	c.fillStyle = pal.bright;
	c.fill();
	disc(c, p.x, p.y, s * 0.24);
	c.fillStyle = '#fffdf2';
	c.fill();
}

function jewel(c, b, color, pal) {
	glow(c, b.x, b.y, b.r * 2.7, color, 0.6);
	c.save();
	c.translate(b.x, b.y);
	c.scale(b.r, b.r);
	c.strokeStyle = pal.bright;
	c.lineWidth = 0.07;
	c.beginPath();
	for (let i = 0; i < 8; i++) {
		const a = (i * TAU) / 8;
		const reach = i % 2 ? 1.45 : 2.1;
		c.moveTo(Math.cos(a) * 1.15, Math.sin(a) * 1.15);
		c.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
	}
	c.stroke();
	const points = [
		[0, -1.15],
		[0.85, -0.25],
		[0.55, 0.75],
		[0, 1.15],
		[-0.55, 0.75],
		[-0.85, -0.25]
	];
	points.forEach((q, i) => {
		const n = points[(i + 1) % 6];
		c.beginPath();
		c.moveTo(0, 0);
		c.lineTo(q[0], q[1]);
		c.lineTo(n[0], n[1]);
		c.closePath();
		c.fillStyle = color;
		c.fill();
		c.fillStyle = i > 3 ? `rgba(255,255,255,${0.35 + (i - 4) * 0.25})` : `rgba(10,8,40,${0.08 + i * 0.1})`;
		c.fill();
	});
	c.beginPath();
	points.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
	c.closePath();
	c.strokeStyle = pal.dark ? '#fff2c8' : '#6c4310';
	c.lineWidth = 0.1;
	c.stroke();
	c.restore();
}

function spots(c, list, color) {
	c.fillStyle = color;
	for (const [x, y, rx, ry = rx, turn = 0] of list) {
		c.beginPath();
		c.ellipse(x, y, rx, ry, turn, 0, TAU);
		c.fill();
	}
}

function texture(c, i) {
	if (i === 1 || i === 2) {
		for (let j = -4; j <= 4; j++) {
			c.fillStyle = j % 2 ? 'rgba(92,48,20,.28)' : 'rgba(255,246,218,.25)';
			c.fillRect(-1, j * 0.22 - 0.07, 2, i === 2 ? 0.15 : 0.09);
		}
		if (i === 2) spots(c, [[0.35, 0.32, 0.25, 0.13]], 'rgba(174,55,32,.78)');
	} else if (i === 3) {
		spots(
			c,
			[
				[-0.3, 0.1, 0.45, 0.17, 0.3],
				[0.4, -0.2, 0.32, 0.14, -0.4],
				[0.2, 0.55, 0.4, 0.12]
			],
			'rgba(82,24,12,.42)'
		);
		spots(c, [[0, -0.94, 0.38, 0.16]], 'rgba(255,248,238,.9)');
	} else if (i === 4) {
		for (let j = 0; j < 18; j++) {
			const r = Math.sqrt(j / 18) * 0.9;
			const a = j * 2.39996;
			spots(
				c,
				[[Math.cos(a) * r, Math.sin(a) * r, 0.12, 0.08, a]],
				j % 3 ? 'rgba(255,250,196,.35)' : 'rgba(214,88,8,.28)'
			);
		}
	} else if (i === 5) {
		c.lineWidth = 0.13;
		for (let j = -3; j <= 3; j++) {
			c.beginPath();
			c.moveTo(-1, j * 0.3 + 0.15);
			c.quadraticCurveTo(0, j * 0.3 - 0.25, 1, j * 0.3 + 0.12);
			c.strokeStyle = j % 2 ? 'rgba(255,255,240,.36)' : 'rgba(150,92,42,.24)';
			c.stroke();
		}
	} else if (i === 6 || i === 7) {
		const craters = [
			[-0.35, -0.3, 0.2],
			[0.3, 0.1, 0.25],
			[-0.15, 0.5, 0.16],
			[0.45, -0.5, 0.13],
			[-0.65, 0.2, 0.12]
		];
		spots(c, craters, 'rgba(48,46,68,.34)');
		spots(
			c,
			craters.map(([x, y, r]) => [x + 0.04, y + 0.05, r * 0.72]),
			'rgba(255,255,255,.17)'
		);
	} else if (i === 8) {
		spots(
			c,
			[
				[-0.4, -0.3, 0.36, 0.25, 0.5],
				[-0.15, 0.4, 0.18, 0.36, -0.3],
				[0.48, -0.15, 0.27, 0.45, 0.2]
			],
			'rgba(72,148,78,.92)'
		);
		spots(
			c,
			[
				[0, -0.65, 0.5, 0.07, 0.1],
				[0.2, 0.18, 0.55, 0.07, -0.2],
				[-0.3, 0.72, 0.4, 0.06]
			],
			'rgba(255,255,255,.72)'
		);
	}
}

function saturnRings(c, front) {
	for (const [r, width, color] of [
		[1.5, 0.2, 'rgba(238,211,154,.92)'],
		[1.78, 0.2, 'rgba(192,150,92,.9)'],
		[2.03, 0.08, 'rgba(242,222,176,.8)']
	]) {
		c.beginPath();
		c.ellipse(0, 0, r, r * 0.32, -0.32, front ? 0 : Math.PI, front ? Math.PI : TAU);
		c.lineWidth = width;
		c.strokeStyle = color;
		c.stroke();
	}
}

function planet(c, b, color, pal) {
	const i = b.index;
	glow(c, b.x, b.y, b.r * (i === 4 ? 3.2 : i === 8 ? 2.6 : 1.8), color, i === 4 || i === 8 ? 0.6 : 0.24);
	c.save();
	c.translate(b.x, b.y);
	c.scale(b.r, b.r);
	if (i === 1) saturnRings(c, false);
	if (i === 4) {
		c.beginPath();
		for (let j = 0; j < 24; j++) {
			const a = (j * TAU) / 24;
			const reach = j % 2 ? 1.35 : 1.75;
			c.moveTo(Math.cos(a) * 1.08, Math.sin(a) * 1.08);
			c.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
		}
		c.lineWidth = 0.06;
		c.strokeStyle = pal.bright;
		c.stroke();
	}
	c.save();
	disc(c, 0, 0, 1);
	c.clip();
	c.fillStyle = color;
	c.fillRect(-1, -1, 2, 2);
	texture(c, i);
	const shade = c.createRadialGradient(-0.35, -0.4, 0.05, -0.1, -0.1, 1.2);
	shade.addColorStop(0, i === 4 ? 'rgba(255,255,230,.9)' : 'rgba(255,255,255,.55)');
	shade.addColorStop(0.45, 'rgba(255,255,255,0)');
	shade.addColorStop(1, i === 4 ? 'rgba(220,86,0,.4)' : 'rgba(4,4,24,.78)');
	c.fillStyle = shade;
	c.fillRect(-1, -1, 2, 2);
	c.restore();
	disc(c, 0, 0, 1);
	c.lineWidth = 0.07;
	c.strokeStyle = i === 8 ? 'rgba(150,220,255,.95)' : pal.gold(0.6);
	c.stroke();
	if (i === 1) saturnRings(c, true);
	c.restore();
}

function ellipsize(c, text, max) {
	if (c.measureText(text).width <= max) return text;
	const chars = Array.from(text);
	while (chars.length && c.measureText(chars.join('') + '…').width > max) chars.pop();
	return chars.join('').trimEnd() + '…';
}

function placeLabel(L, b, bw, bh, taken) {
	const { w, h, bodies } = L;
	const gap = b.r * (b.index === 1 ? 1.6 : 1) + 16;
	const right = b.x + gap;
	const left = b.x - gap - bw;
	const above = b.y - gap - bh;
	const below = b.y + gap;
	const spotsToTry = [
		[right, b.y - bh / 2],
		[left, b.y - bh / 2],
		[right, above],
		[left, above],
		[right, below],
		[left, below],
		[b.x - bw / 2, above],
		[b.x - bw / 2, below]
	];
	let best = null;
	spotsToTry.forEach(([rawX, rawY], i) => {
		const x = clamp(rawX, 8, Math.max(8, w - 8 - bw));
		const y = clamp(rawY, 8, Math.max(8, h - 8 - bh));
		let cost = i * 0.1 + Math.hypot(x - rawX, y - rawY) * 0.05;
		if (i < 6 && (i % 2 === 0) !== b.x >= w / 2) cost += 1;
		for (const o of bodies) {
			const d = Math.hypot(o.x - clamp(o.x, x, x + bw), o.y - clamp(o.y, y, y + bh));
			if (d < o.r + 3) cost += o === b ? 50 : 4;
		}
		for (const t of taken) {
			if (x < t.x + t.w + 4 && x + bw + 4 > t.x && y < t.y + t.h + 4 && y + bh + 4 > t.y) cost += 100;
		}
		if (!best || cost < best.cost) best = { x, y, w: bw, h: bh, cost };
	});
	return best;
}

function drawLabel(c, L, b, level, pal, strong, taken) {
	const max = Math.min(L.w - 40, 230);
	const titleFont = `650 14px ${SANS}`;
	const noteFont = `500 12px ${SANS}`;
	c.font = titleFont;
	const title = ellipsize(c, `${str(level.glyph)} ${str(level.name)}`.trim(), max);
	const titleWidth = c.measureText(title).width;
	c.font = noteFont;
	const note = ellipsize(c, str(level.label), max);
	const bw = Math.max(titleWidth, c.measureText(note).width) + 24;
	const bh = note ? 46 : 30;
	const box = placeLabel(L, b, bw, bh, taken);
	taken.push(box);

	const ex = clamp(b.x, box.x, box.x + bw);
	const ey = clamp(b.y, box.y, box.y + bh);
	const d = Math.hypot(ex - b.x, ey - b.y);
	if (d > b.r + 2) {
		c.beginPath();
		c.moveTo(b.x + ((ex - b.x) / d) * (b.r + 2), b.y + ((ey - b.y) / d) * (b.r + 2));
		c.lineTo(ex, ey);
		c.lineWidth = strong ? 1.5 : 1;
		c.strokeStyle = pal.bright;
		c.stroke();
		disc(c, ex, ey, 2.2);
		c.fillStyle = pal.bright;
		c.fill();
	}
	c.beginPath();
	if (typeof c.roundRect === 'function') c.roundRect(box.x, box.y, bw, bh, 8);
	else c.rect(box.x, box.y, bw, bh);
	c.fillStyle = pal.panel;
	c.fill();
	c.lineWidth = strong ? 1.4 : 0.9;
	c.strokeStyle = pal.gold(strong ? 0.95 : 0.6);
	c.stroke();
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	c.font = titleFont;
	c.fillStyle = pal.text;
	c.fillText(title, box.x + bw / 2, box.y + (note ? 16 : 15));
	if (note) {
		c.font = noteFont;
		c.fillStyle = pal.soft;
		c.fillText(note, box.x + bw / 2, box.y + 33);
	}
}

export function funnel74(canvas, options = {}) {
	const { dark = true, roll = -30, tilt = 24, zoom = 1, selected = -1, hover = -1 } = options;
	const levels = options.levels ?? [];
	const signs = options.signs ?? [];
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const c = canvas.getContext('2d');
	if (!c || !(w > 0 && h > 0)) return () => -1;

	const dpr = clamp(num(globalThis.devicePixelRatio, 1), 1, 3);
	const width = Math.round(w * dpr);
	const height = Math.round(h * dpr);
	if (canvas.width !== width) canvas.width = width;
	if (canvas.height !== height) canvas.height = height;
	c.setTransform(width / w, 0, 0, height / h, 0, 0);

	const pal = palette(dark);
	const L = layout74(w, h, { roll, tilt, zoom, levels });
	const progress = clamp(num(options.progress, 0), 0, 9);
	const active = [...new Set([selected, hover])].filter((i) => L.bodies[i]);

	c.save();
	background(c, w, h, pal);
	mesh(c, L, pal, levels, active);
	crown(c, L, pal, signs);
	journey(c, L, pal, progress);

	for (const b of [...L.bodies].sort((a, z) => a.near - z.near)) {
		const color = str(levels[b.index].color) || '#d9ae62';
		if (b.index === 0 || b.index === 9) jewel(c, b, color, pal);
		else planet(c, b, color, pal);
		if (active.includes(b.index)) {
			disc(c, b.x, b.y, b.r + 5);
			c.lineWidth = b.index === selected ? 2 : 1.1;
			c.strokeStyle = pal.bright;
			c.stroke();
		} else if (b.index > 0 && b.index < 8) {
			const side = b.x > w - 28 ? -1 : 1;
			const x = b.x + side * (b.r * (b.index === 1 ? 2 : 1) + 9);
			c.font = `600 12px ${SERIF}`;
			c.textAlign = 'center';
			c.textBaseline = 'middle';
			c.lineJoin = 'round';
			c.lineWidth = 3;
			c.strokeStyle = pal.halo;
			c.strokeText(str(levels[b.index].glyph), x, b.y);
			c.fillStyle = pal.text;
			c.fillText(str(levels[b.index].glyph), x, b.y);
		}
	}
	traveler(c, L, pal, progress);
	const taken = [];
	for (const i of active) drawLabel(c, L, L.bodies[i], levels[i], pal, i === selected, taken);
	c.restore();

	return (x, y) => L.hit(x, y);
}
