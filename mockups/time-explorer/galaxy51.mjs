// galaxy51.mjs
// NatalView V51: the Milky Way over the local horizon, drawn on Canvas2D.
// The band's grain is illustrative and deterministic. Every position comes from the caller.
// project51 is also exported so that UI overlays and tests share the renderer's geometry.

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const EYE = 5; // camera distance in sphere radii

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const finite = (n, fallback) => (Number.isFinite(n) ? n : fallback);
const rgba = (rgb, a) => `rgba(${rgb},${a})`;
const placed = (p) => Boolean(p) && Number.isFinite(p.az) && Number.isFinite(p.alt);

const NIGHT = {
	sky: ['#17264d', '#0b1530', '#060c1e'],
	halo: '8,15,35',
	ink: '240,236,222',
	soft: '164,178,214',
	gold: '236,200,120',
	rose: '255,122,160',
	core: '255,250,238',
	disk: '32,52,100',
	diskEdge: '12,22,50',
	grains: ['255,252,244', '250,213,140', '207,190,255'],
	glow: ['186,176,240', '250,206,140'],
	blend: 'lighter',
	haze: 0.05,
	grainAlpha: [0.3, 0.48, 0.7, 0.95]
};
const DAY = {
	sky: ['#fffdf7', '#f8f1e2', '#eee3cd'],
	halo: '253,248,237',
	ink: '62,48,32',
	soft: '132,110,80',
	gold: '156,108,38',
	rose: '192,56,98',
	core: '255,250,240',
	disk: '255,252,243',
	diskEdge: '229,212,180',
	grains: ['128,102,70', '180,124,38', '128,106,170'],
	glow: ['168,148,196', '208,158,80'],
	blend: 'source-over',
	haze: 0.042,
	grainAlpha: [0.28, 0.44, 0.62, 0.86]
};

function seeded(seed) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// Grain is stored in galactic coordinates once, then projected on each draw.
const GRAINS = (() => {
	const rnd = seeded(51);
	const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd());
	const out = [];
	while (out.length < 6400) {
		const bulge = rnd() < 0.3;
		const l = bulge ? gauss() * 13 : rnd() * 360 - 180;
		const cygnus = 0.25 * Math.exp(-(((l - 78) / 14) ** 2));
		if (!bulge && rnd() * 1.1 > 0.62 + 0.38 * Math.cos(l * RAD) + cygnus) continue;
		const b = clamp(gauss() * (3 + 5.2 * Math.exp(-((l / 20) ** 2))), -23, 23);
		// A suggestion of the dark dust lane running from the center towards Cygnus.
		const lane = 0.8 + 1.5 * Math.sin(l * 0.06);
		if (l > -28 && l < 84 && Math.abs(b - lane) < 1.3 && rnd() < 0.76) continue;
		const pick = rnd();
		const size = pick < 0.86 ? 0.6 + rnd() * 0.55 : pick < 0.985 ? 1.15 + rnd() * 0.6 : 1.9 + rnd() * 0.6;
		const warm = 0.2 + 0.35 * Math.exp(-((l / 30) ** 2));
		const hue = rnd();
		const tone = hue < warm ? 1 : hue < warm + 0.24 ? 2 : 0;
		out.push({ l: (l + 720) % 360, rise: Math.tan(b * RAD), size, tone, level: Math.floor(rnd() * 4) });
	}
	return out;
})();

/** Geometry shared by drawing and hit testing. The viewer looks north from above the horizon. */
export function project51(w, h, { roll = 0, tilt = 18 } = {}) {
	const lift = clamp(finite(tilt, 18), 15, 80) * RAD;
	const turn = finite(roll, 0);
	const st = Math.sin(lift);
	const ct = Math.cos(lift);
	const R = Math.max(20, Math.min(w, h) / 2 - 12) / 1.17;
	const cx = w / 2;
	const cy = h / 2;
	const dir = (az, alt, r = 1) => {
		const a = (az + turn) * RAD;
		const e = alt * RAD;
		return [r * Math.cos(e) * Math.sin(a), r * Math.cos(e) * Math.cos(a), r * Math.sin(e)];
	};
	const at = ([x, y, z]) => {
		const depth = z * st - y * ct;
		const k = (EYE / (EYE - depth)) * R;
		return { x: cx + x * k, y: cy - (z * ct + y * st) * k, depth };
	};
	return { R, cx, cy, dir, at, point: (az, alt, r = 1) => at(dir(az, alt, r)) };
}

const unit = (v) => {
	const n = Math.hypot(v[0], v[1], v[2]);
	return n > 1e-9 ? [v[0] / n, v[1] / n, v[2] / n] : [0, 0, 1];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function galaxy51(canvas, options = {}) {
	const {
		dark = true,
		band = [],
		stars = [],
		planets = [],
		roll = 0,
		tilt = 18,
		selected = -1,
		hover = -1
	} = options;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w > 0) || !(h > 0)) return () => -1;

	const dpr = clamp(finite(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(w * dpr);
	const bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;

	const C = dark ? NIGHT : DAY;
	const view = project51(w, h, { roll, tilt });
	const { R, cx, cy, dir, at, point } = view;
	const scale = clamp(R / 280, 0.62, 1.2);
	const planetR = clamp(R * 0.052, 8.5, 13);
	const labels = [];

	// Projected items, in the same order as the hit codes.
	const place = (p) => {
		if (!placed(p)) return null;
		const v = dir(p.az, p.alt);
		return { ...at(v), v, below: p.alt < 0 };
	};
	const planetAt = planets.slice(0, 10).map(place);
	const starAt = stars.map(place);
	const hasBand = band.length === 360 && band.every(placed);
	const bandAt = hasBand ? band.map(place) : [];
	const normals = bandAt.map((_, i) => unit(cross(bandAt[(i + 358) % 360].v, bandAt[(i + 2) % 360].v)));
	const itemAt = (code) => {
		if (!Number.isInteger(code) || code < 0) return null;
		return (code < 10 ? planetAt[code] : code < 370 ? bandAt[code - 10] : starAt[code - 370]) ?? null;
	};

	// Drawing helpers
	const line = (a, b) => {
		ctx.beginPath();
		ctx.moveTo(a.x, a.y);
		ctx.lineTo(b.x, b.y);
		ctx.stroke();
	};
	const dot = (p, r, fill) => {
		ctx.fillStyle = fill;
		ctx.beginPath();
		ctx.arc(p.x, p.y, r, 0, TAU);
		ctx.fill();
	};
	const ring = (p, r, stroke, width = 1) => {
		ctx.strokeStyle = stroke;
		ctx.lineWidth = width;
		ctx.beginPath();
		ctx.arc(p.x, p.y, r, 0, TAU);
		ctx.stroke();
	};
	const glow = (p, r, rgb, a) => {
		const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
		g.addColorStop(0, rgba(rgb, a));
		g.addColorStop(0.4, rgba(rgb, a * 0.42));
		g.addColorStop(1, rgba(rgb, 0));
		dot(p, r, g);
	};
	const flare = (p, r, rgb, a) => {
		ctx.strokeStyle = rgba(rgb, a);
		ctx.lineWidth = 0.7;
		line({ x: p.x - r, y: p.y }, { x: p.x + r, y: p.y });
		line({ x: p.x, y: p.y - r }, { x: p.x, y: p.y + r });
	};
	const circle = (alt, r = 1) => {
		ctx.beginPath();
		for (let a = 0; a <= 360; a += 3) {
			const p = point(a, alt, r);
			if (a) ctx.lineTo(p.x, p.y);
			else ctx.moveTo(p.x, p.y);
		}
		ctx.closePath();
	};
	const text = (value, x, y, size, color, weight = 500) => {
		ctx.font = `${weight} ${size}px ui-sans-serif, system-ui, sans-serif`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.lineJoin = 'round';
		ctx.lineWidth = 3;
		ctx.strokeStyle = rgba(C.halo, 0.85);
		ctx.strokeText(value, x, y);
		ctx.fillStyle = color;
		ctx.fillText(value, x, y);
	};
	// Places a label beside a marker. Optional labels give way when there is no room.
	const label = (value, p, gap, color, forced = false) => {
		const size = clamp(11.5 * scale, 10, 13);
		ctx.font = `600 ${size}px ui-sans-serif, system-ui, sans-serif`;
		const half = ctx.measureText(value).width / 2 + 3;
		const spots = [
			[gap + half, 0],
			[-gap - half, 0],
			[0, -gap - size * 0.7],
			[0, gap + size * 0.7]
		].map(([dx, dy]) => ({
			x: p.x + dx,
			y: p.y + dy,
			half,
			tall: size * 0.65
		}));
		const inside = (s) => s.x - half > 2 && s.x + half < w - 2 && s.y - s.tall > 2 && s.y + s.tall < h - 2;
		const free = (s) =>
			labels.every((o) => Math.abs(o.x - s.x) > o.half + s.half || Math.abs(o.y - s.y) > o.tall + s.tall);
		let spot = spots.find((s) => inside(s) && free(s));
		if (!spot && forced) {
			spot = spots.find(inside) ?? spots[2];
			spot.x = half * 2 < w ? clamp(spot.x, half + 2, w - half - 2) : cx;
			spot.y = clamp(spot.y, size, h - size);
		}
		if (!spot) return;
		labels.push(spot);
		text(value, spot.x, spot.y, size, color, 600);
	};

	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'source-over';
	ctx.clearRect(0, 0, w, h);
	ctx.save();

	// Sky
	const sky = ctx.createRadialGradient(cx, cy - R * 0.25, 0, cx, cy, Math.hypot(w, h) / 2);
	sky.addColorStop(0, C.sky[0]);
	sky.addColorStop(0.55, C.sky[1]);
	sky.addColorStop(1, C.sky[2]);
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);

	// Celestial sphere: silhouette and two altitude circles
	ring({ x: cx, y: cy }, (R * EYE) / Math.sqrt(EYE * EYE - 1), rgba(C.soft, 0.16), 0.8);
	ctx.strokeStyle = rgba(C.soft, 0.11);
	for (const alt of [30, 60]) {
		circle(alt);
		ctx.stroke();
	}

	// Sort the grain by half of the sky, tone and brightness to keep style changes few.
	const buckets = Array.from({ length: 24 }, () => []);
	if (hasBand) {
		const count = Math.min(GRAINS.length, Math.round(1500 + R * 13));
		for (let n = 0; n < count; n++) {
			const g = GRAINS[n];
			const i = Math.floor(g.l) % 360;
			const f = g.l - Math.floor(g.l);
			const a = bandAt[i].v;
			const b = bandAt[(i + 1) % 360].v;
			const up = normals[i];
			const v = unit([0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * f + up[j] * g.rise));
			const p = at(v);
			p.size = g.size * (0.72 + scale * 0.42) * (1 + p.depth * 0.14);
			buckets[(v[2] < 0 ? 12 : 0) + g.tone * 4 + g.level].push(p);
		}
	}

	const drawBand = (below) => {
		if (!hasBand) return;
		const dim = below ? 0.36 : 1;
		ctx.save();
		ctx.globalCompositeOperation = C.blend;
		for (let i = 0; i < 360; i += 3) {
			const p = bandAt[i];
			if (p.below !== below) continue;
			const near = Math.exp(-((Math.min(i, 360 - i) / 24) ** 2));
			glow(p, R * (0.13 + near * 0.13), C.glow[0], C.haze * dim);
			glow(p, R * (0.07 + near * 0.13), C.glow[1], C.haze * (0.6 + near * 1.3) * dim);
		}
		for (let k = 0; k < 12; k++) {
			ctx.fillStyle = rgba(C.grains[k >> 2], C.grainAlpha[k & 3] * dim);
			for (const p of buckets[(below ? 12 : 0) + k]) {
				if (p.size < 1.7) ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
				else {
					ctx.beginPath();
					ctx.arc(p.x, p.y, p.size / 2, 0, TAU);
					ctx.fill();
				}
			}
		}
		ctx.restore();

		// Gold centerline, dashed under the horizon, with a dot every 30 degrees
		ctx.save();
		ctx.setLineDash(below ? [3, 4] : []);
		ctx.lineCap = 'round';
		ctx.beginPath();
		for (let i = 0; i < 360; i++) {
			const a = bandAt[i];
			const b = bandAt[(i + 1) % 360];
			if ((a.below && b.below) !== below) continue;
			const prev = bandAt[(i + 359) % 360];
			if (i === 0 || (prev.below && a.below) !== below) ctx.moveTo(a.x, a.y);
			ctx.lineTo(b.x, b.y);
		}
		if (!below) {
			ctx.strokeStyle = rgba(C.gold, 0.14);
			ctx.lineWidth = 4 * scale;
			ctx.stroke();
		}
		ctx.strokeStyle = rgba(C.gold, below ? 0.34 : 0.88);
		ctx.lineWidth = below ? 0.8 : 1.15;
		ctx.stroke();
		ctx.restore();
		for (let i = 30; i < 360; i += 30) {
			if (bandAt[i].below === below) dot(bandAt[i], 1.7 * scale, rgba(C.gold, below ? 0.4 : 1));
		}
	};

	const starRadius = (s) => clamp(2.7 - finite(s.mag, 3) * 0.48, 0.9, 3.5) * (0.6 + scale * 0.4);
	const drawStars = (below) => {
		stars.forEach((s, i) => {
			const p = starAt[i];
			if (!p || p.below !== below) return;
			const r = starRadius(s);
			const a = below ? 0.42 : 1;
			glow(p, r * 4, C.grains[1], 0.38 * a);
			if (finite(s.mag, 3) < 1) flare(p, r * 2.8, C.ink, 0.5 * a);
			dot(p, r, rgba(dark ? C.core : C.ink, a));
		});
	};

	const drawPlanets = (below) => {
		planetAt
			.map((p, i) => ({ p, i }))
			.filter(({ p }) => p && p.below === below)
			.sort((a, b) => a.p.depth - b.p.depth)
			.forEach(({ p, i }) => {
				const { color, glyph } = planets[i];
				const tint = color || rgba(C.gold, 1);
				ctx.save();
				const alpha = below ? 0.52 : 1;
				ctx.globalAlpha = alpha * 0.16;
				dot(p, planetR * 1.55, tint);
				ctx.globalAlpha = alpha;
				dot(p, planetR, rgba(C.halo, 0.94));
				ring(p, planetR, tint, 1.5);
				const sign = String(glyph ?? '');
				ctx.font = `${planetR * 1.4}px "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", serif`;
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				ctx.fillStyle = rgba(C.ink, 1);
				// The text variation selector stops phones from substituting emoji.
				ctx.fillText(sign.endsWith('\uFE0E') ? sign : `${sign}\uFE0E`, p.x, p.y + planetR * 0.06);
				ctx.restore();
			});
	};

	const drawDisk = () => {
		circle(0);
		const fill = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.25);
		fill.addColorStop(0, rgba(C.disk, 0.66));
		fill.addColorStop(0.65, rgba(C.disk, 0.42));
		fill.addColorStop(1, rgba(C.diskEdge, 0.6));
		ctx.fillStyle = fill;
		ctx.fill();
		const rings = R > 150 ? 12 : 6;
		for (let i = 1; i < rings; i++) {
			circle(0, i / rings);
			ctx.strokeStyle = rgba(C.soft, i % 3 ? 0.13 : 0.27);
			ctx.lineWidth = 0.7;
			ctx.stroke();
		}
		for (let a = 0; a < 360; a += 15) {
			ctx.strokeStyle = rgba(a % 90 ? C.soft : C.gold, a % 90 ? 0.13 : 0.36);
			ctx.lineWidth = 0.7;
			line(point(a, 0, a % 90 ? 1 / 6 : 0), point(a, 0));
		}
		// Luminous rim
		circle(0);
		for (const [width, a] of [
			[8, 0.06],
			[4, 0.13],
			[1.3, 0.92]
		]) {
			ctx.strokeStyle = rgba(C.gold, a);
			ctx.lineWidth = width * (width > 2 ? scale : 1);
			ctx.stroke();
		}
		circle(0, 0.955);
		ctx.strokeStyle = rgba(C.gold, 0.34);
		ctx.lineWidth = 0.7;
		ctx.stroke();
		const step = R > 210 ? 1 : R > 120 ? 2 : 5;
		for (let a = 0; a < 360; a += step) {
			const major = a % 30 === 0;
			const mid = a % 10 === 0;
			ctx.strokeStyle = rgba(C.gold, major ? 0.95 : mid ? 0.6 : 0.32);
			ctx.lineWidth = major ? 1.3 : 0.7;
			line(point(a, 0, major ? 0.925 : mid ? 0.955 : 0.975), point(a, 0));
		}
		if (R > 170) {
			for (let a = 30; a < 360; a += 30) {
				if (a % 90 === 0) continue;
				const p = point(a, 0, 1.085);
				text(`${a}°`, p.x, p.y, 9.5, rgba(C.soft, 0.95));
			}
		}
		['N', 'E', 'S', 'W'].forEach((name, i) => {
			const p = point(i * 90, 0, 1.13);
			const size = clamp(15 * scale, 11, 17);
			text(name, p.x, p.y, size, rgba(i ? C.ink : C.gold, 1), 700);
			labels.push({ x: p.x, y: p.y, half: size * 0.6, tall: size * 0.6 });
		});
	};

	const drawRay = () => {
		const origin = { x: cx, y: cy };
		if (hasBand) {
			const p = bandAt[0];
			const a = p.below ? 0.48 : 1;
			ctx.save();
			ctx.lineCap = 'round';
			for (const [width, alpha] of [
				[11, 0.07],
				[6, 0.14],
				[3, 0.28],
				[1.3, 0.95]
			]) {
				ctx.strokeStyle = rgba(C.rose, alpha * a);
				ctx.lineWidth = width * (width > 2 ? scale : 1);
				line(origin, p);
			}
			glow(p, 30 * scale, C.rose, 0.6 * a);
			glow(p, 13 * scale, C.gold, 0.7 * a);
			flare(p, 13 * scale, C.rose, 0.8 * a);
			dot(p, 4.4 * scale, rgba(C.rose, a));
			dot(p, 2.4 * scale, rgba(C.core, a));
			ctx.restore();
		}
		glow(origin, 17 * scale, C.gold, 0.6);
		dot(origin, 3.6 * scale, rgba(C.gold, 1));
		dot(origin, 1.6 * scale, rgba(C.core, 1));
	};

	// Hover and selection share one marker. Selection is stronger and also links to the horizon.
	const mark = (code, strong) => {
		const p = itemAt(code);
		if (!p) return;
		const tone = strong ? C.gold : C.ink;
		const isBand = code >= 10 && code < 370;
		const r = code < 10 ? planetR + 4 : isBand ? 7 * scale + 1 : starRadius(stars[code - 370]) + 5;
		ctx.save();
		if (isBand) {
			const up = normals[code - 10];
			const edge = (side) => at(unit(p.v.map((n, j) => n + up[j] * side * 0.13)));
			ctx.strokeStyle = rgba(tone, 0.9);
			ctx.lineWidth = strong ? 1.8 : 1.2;
			line(edge(-1), edge(1));
			dot(p, 2.8 * scale, rgba(tone, 1));
		}
		const foot = at([p.v[0], p.v[1], 0]);
		ctx.setLineDash([2, 4]);
		ctx.strokeStyle = rgba(tone, strong ? 0.7 : 0.4);
		ctx.lineWidth = 1;
		line(p, foot);
		if (strong) line(foot, { x: cx, y: cy });
		ctx.setLineDash([]);
		dot(foot, 1.8, rgba(tone, 0.8));
		glow(p, r * 2.3, tone, strong ? 0.32 : 0.2);
		ring(p, r, rgba(tone, 1), strong ? 1.8 : 1.2);
		if (strong) ring(p, r + 3.5, rgba(tone, 0.4), 1);
		ctx.restore();
		if (isBand) label(`ℓ ${code - 10}°`, p, r + 5, rgba(tone, 1), true);
		else if (code >= 370 && stars[code - 370].name) label(stars[code - 370].name, p, r + 5, rgba(tone, 1), true);
	};

	// Lower half first, seen through the translucent horizon, then everything above it.
	drawBand(true);
	drawStars(true);
	drawDisk();
	drawPlanets(true);
	drawBand(false);
	drawStars(false);
	drawRay();
	drawPlanets(false);
	for (const p of planetAt) if (p) labels.push({ x: p.x, y: p.y, half: planetR, tall: planetR });
	mark(selected, true);
	if (hover !== selected) mark(hover, false);
	if (hasBand && R > 120 && selected !== 10 && hover !== 10) {
		label('Sgr A*', bandAt[0], 12 * scale, rgba(C.rose, bandAt[0].below ? 0.65 : 1));
	}
	if (R > 170) {
		stars
			.map((s, i) => ({ s, i }))
			.filter(({ s, i }) => starAt[i] && !starAt[i].below && s.name && s.mag < 1.3)
			.filter(({ i }) => i + 370 !== selected && i + 370 !== hover)
			.sort((a, b) => a.s.mag - b.s.mag)
			.forEach(({ s, i }) => label(s.name, starAt[i], starRadius(s) + 4, rgba(C.ink, 0.78)));
	}
	ctx.restore();

	return (x, y) => {
		if (!(x >= 0 && y >= 0 && x <= w && y <= h)) return -1;
		let best = -1;
		let score = Infinity;
		// Visible items win near ties with ghosted ones. Stars win near ties with the band.
		const scan = (items, base, reach, bonus) => {
			items.forEach((p, i) => {
				if (!p) return;
				const d = Math.hypot(p.x - x, p.y - y);
				const s = d - bonus + (p.below ? 1.5 : 0);
				if (d <= reach && s < score) {
					score = s;
					best = base + i;
				}
			});
		};
		scan(planetAt, 0, Math.max(planetR + 5, 16), 0);
		if (best >= 0) return best;
		scan(starAt, 370, 12, 5);
		scan(bandAt, 10, 12, 0);
		return best;
	};
}
