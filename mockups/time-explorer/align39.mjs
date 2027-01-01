// align39.mjs
// roll: degrees added to every longitude (counterclockwise seen from ecliptic north).
// tilt: degrees away from overhead; 0 = face-on, 90 = edge-on.
// align39 draws one frame and returns the hit function itself:
//   const hit = align39(canvas, options); hit(x, y) -> planet index or -1
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const SIZE = [0.6, 0.8, 0.7, 1.3, 1.1, 0.9, 0.9];
const SATURN = 4;
const UI = 'system-ui, sans-serif';
const SYMBOLS = '"Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", serif';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const norm = (deg) => ((deg % 360) + 360) % 360;
const rgba = (rgb, a) => `rgba(${rgb},${a})`;

const THEMES = {
	dark: { bg: ['#17274f', '#070c1d'], halo: '#0b1430', ink: '#f6e9c8', line: '226,188,106', pink: '255,112,176' },
	light: { bg: ['#fffbf2', '#efe2ca'], halo: '#fbf4e6', ink: '#46321a', line: '142,98,42', pink: '200,36,110' }
};

export function arc39(planets) {
	const lons = planets.map((p) => norm(p.lon)).sort((a, b) => a - b);
	if (!lons.length) return { start: 0, span: 0 };
	let start = lons[0];
	let gap = -1;
	lons.forEach((lon, i) => {
		const previous = i ? lons[i - 1] : lons[lons.length - 1] - 360;
		if (lon - previous > gap) {
			gap = lon - previous;
			start = lon;
		}
	});
	return { start, span: Math.max(0, 360 - gap) };
}

// Pick the least crowded spot around each planet for its glyph.
function placeGlyphs(points, size, box) {
	const placed = [];
	for (const p of points) {
		let best = null;
		for (let n = 0; n < 24; n++) {
			const reach = p.s + size * (0.65 + Math.floor(n / 8) * 0.6);
			const x = p.x + Math.cos((n * TAU) / 8 - TAU / 8) * reach;
			const y = p.y + Math.sin((n * TAU) / 8 - TAU / 8) * reach;
			let cost = n * 0.12;
			for (const q of placed) cost += Math.max(0, size - Math.hypot(x - q.x, y - q.y)) * 2;
			for (const q of points) cost += Math.max(0, q.s + size * 0.5 - Math.hypot(x - q.x, y - q.y));
			const half = size / 2;
			cost += 9 * (Math.max(0, box[0] + half - x) + Math.max(0, x + half - box[2]));
			cost += 9 * (Math.max(0, box[1] + half - y) + Math.max(0, y + half - box[3]));
			if (!best || cost < best.cost) best = { x, y, cost, i: p.i, far: n >= 8, from: p };
		}
		placed.push(best);
	}
	return placed;
}

export function align39(canvas, options) {
	const { planets, roll = 0, tilt = 30, dark = true, signs, selected = -1, hover = -1 } = options;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const dpr = globalThis.devicePixelRatio || 1;
	if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
	if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
	const ctx = canvas.getContext('2d');
	if (!ctx || w < 1 || h < 1) return () => -1;

	const theme = dark ? THEMES.dark : THEMES.light;
	const { ink, line, pink } = theme;
	const edgeH = clamp(h * 0.22, 56, 130);
	const top = 8 + edgeH;
	const bottom = h - 18;
	const cx = w / 2;
	const cy = (top + bottom) / 2;
	const R = Math.max(30, Math.min(w / 2 - 14, (bottom - top) / 2 - 8));
	const inner = R - Math.max(12, R * 0.09);
	const base = clamp(R * 0.036, 4, 10);
	const font = clamp(R * 0.06, 9, 13);
	const glyphSize = clamp(R * 0.085, 12, 20);
	const cos = Math.cos(clamp(tilt, 0, 90) * RAD);
	const sin = Math.sin(clamp(tilt, 0, 90) * RAD);

	const orbit = (au) => inner * (0.19 + 0.74 * clamp(Math.log(au / 0.3) / Math.log(31 / 0.3), 0, 1));
	const project = (oy, c, s, lift, scale) =>
		planets.map((p, i) => {
			const a = (p.lon + roll) * RAD;
			const r = orbit(p.distance) * Math.cos(p.lat * RAD);
			const z = orbit(p.distance) * Math.sin(p.lat * RAD) * lift;
			const y = r * Math.sin(a);
			return {
				i,
				r,
				x: cx + r * Math.cos(a),
				y: oy - y * c - z * s,
				depth: z * c - y * s,
				s: base * SIZE[i] * scale
			};
		});
	const glow = (color = 'transparent', blur = 0) => {
		ctx.shadowColor = color;
		ctx.shadowBlur = blur * dpr;
	};
	const stroke = (color, width) => {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
	};
	const segment = (x1, y1, x2, y2, color, width) => {
		ctx.beginPath();
		ctx.moveTo(x1, y1);
		ctx.lineTo(x2, y2);
		stroke(color, width);
	};
	const ring = (r, from = 0, to = TAU, reverse = false) => ctx.ellipse(cx, cy, r, r * cos, 0, from, to, reverse);
	const text = (value, x, y, size, color, align = 'center', family = UI) => {
		ctx.font = `600 ${size}px ${family}`;
		ctx.textAlign = align;
		ctx.fillStyle = color;
		ctx.fillText(value, x, y);
	};

	function drawSun(x, y, r) {
		const corona = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.6);
		corona.addColorStop(0, rgba('255,205,96', dark ? 0.75 : 0.6));
		corona.addColorStop(0.4, rgba('255,176,64', dark ? 0.24 : 0.2));
		corona.addColorStop(1, rgba('255,170,60', 0));
		ctx.beginPath();
		ctx.arc(x, y, r * 3.6, 0, TAU);
		ctx.fillStyle = corona;
		ctx.fill();
		const disc = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
		disc.addColorStop(0, '#fffbe2');
		disc.addColorStop(0.5, '#ffd76a');
		disc.addColorStop(1, '#e8962a');
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		ctx.fillStyle = disc;
		ctx.fill();
	}

	function drawPlanet(p, sunY) {
		const { x, y, s, i } = p;
		const { color } = planets[i];
		if (i === selected || i === hover) {
			ctx.beginPath();
			ctx.arc(x, y, s * (i === SATURN ? 2.2 : 1) + 5, 0, TAU);
			stroke(i === selected ? rgba(pink, 1) : rgba(line, 1), i === selected ? 2 : 1.4);
		}
		const saturnRing = (from, to) => {
			if (i !== SATURN) return;
			for (const [size, width] of [
				[2.1, 0.22],
				[1.65, 0.3]
			]) {
				ctx.beginPath();
				ctx.ellipse(x, y, s * size, s * size * 0.34, -0.35, from, to);
				stroke(dark ? '#ecd6a0' : '#a97b3c', Math.max(0.8, s * width));
			}
		};
		saturnRing(Math.PI, TAU);
		glow(color, dark ? 16 : 8);
		ctx.beginPath();
		ctx.arc(x, y, s, 0, TAU);
		ctx.fillStyle = color;
		ctx.fill();
		glow();
		const d = Math.hypot(cx - x, sunY - y) || 1; // the lit side faces the Sun
		const lx = x + ((cx - x) / d) * s * 0.45;
		const ly = y + ((sunY - y) / d) * s * 0.45;
		const shade = ctx.createRadialGradient(lx, ly, s * 0.05, x, y, s * 1.05);
		shade.addColorStop(0, 'rgba(255,255,255,0.8)');
		shade.addColorStop(0.45, 'rgba(255,255,255,0)');
		shade.addColorStop(1, 'rgba(8,10,30,0.6)');
		ctx.fillStyle = shade;
		ctx.fill();
		saturnRing(0, Math.PI);
	}

	const targets = [];
	function drawBodies(points, sunY, sunR, size, box) {
		[...points, { sun: true, depth: 0 }]
			.sort((a, b) => a.depth - b.depth)
			.forEach((p) => (p.sun ? drawSun(cx, sunY, sunR) : drawPlanet(p, sunY)));
		const glyphs = placeGlyphs(points, size, box);
		for (const g of glyphs) {
			if (g.far) segment(g.from.x, g.from.y, g.x, g.y, rgba(line, 0.45), 0.7);
			ctx.font = `600 ${size}px ${SYMBOLS}`;
			ctx.textAlign = 'center';
			ctx.strokeStyle = theme.halo;
			ctx.lineWidth = 3;
			ctx.strokeText(planets[g.i].glyph, g.x, g.y);
			text(planets[g.i].glyph, g.x, g.y, size, g.i === selected ? rgba(pink, 1) : ink, 'center', SYMBOLS);
		}
		targets.push(...points, ...glyphs);
	}

	// Background
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, w, h);
	ctx.textBaseline = 'middle';
	ctx.lineJoin = 'round';
	glow();
	const sky = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75);
	sky.addColorStop(0, theme.bg[0]);
	sky.addColorStop(1, theme.bg[1]);
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);
	const noise = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
	for (let i = 1; dark && i <= 80; i++) {
		ctx.fillStyle = rgba('255,244,214', 0.12 + noise(i + 400) * 0.4);
		ctx.fillRect(noise(i) * w, noise(i + 200) * h, 1.1, 1.1);
	}

	const arc = arc39(planets);
	const from = -(arc.start + roll) * RAD; // canvas angles run clockwise
	const to = from - arc.span * RAD;

	// Edge-on projection: shares cx, roll and radii with the orrery, so planets line up vertically.
	const half = (edgeH - 18) / 2;
	const edgeY = 8 + 16 + half;
	const lift = Math.max(1, Math.floor((half - 5) / (inner * 0.035)));
	ctx.beginPath();
	ctx.roundRect(6, 6, w - 12, edgeH, 8);
	ctx.fillStyle = rgba(line, dark ? 0.06 : 0.08);
	ctx.fill();
	stroke(rgba(line, 0.28), 0.8);
	text(`Edge-on · height ×${lift}`, 14, 17, clamp(font, 9, 12), ink, 'left');
	text('N', 17, edgeY - 9, 9, rgba(line, 1));
	text('S', 17, edgeY + 9, 9, rgba(line, 1));
	segment(cx - R, edgeY, cx + R, edgeY, rgba(line, 0.75), 1);
	const reach = [0];
	for (let n = 0; n <= 48; n++) reach.push(Math.cos(from + ((to - from) * n) / 48) * R);
	segment(cx + Math.min(...reach), edgeY, cx + Math.max(...reach), edgeY, rgba(pink, 0.65), 3);
	const edge = project(edgeY, 0, 1, lift, 0.8);
	for (const p of edge) segment(p.x, edgeY, p.x, p.y, rgba(line, 0.8), 1);
	drawBodies(edge, edgeY, clamp(R * 0.035, 4, 9), Math.min(glyphSize, 14), [8, 22, w - 8, 4 + edgeH]);

	// Zodiac band
	const band = ctx.createLinearGradient(cx - R, cy - R * cos, cx + R, cy + R * cos);
	band.addColorStop(0, rgba(line, 0.14));
	band.addColorStop(0.5, rgba(line, 0.36));
	band.addColorStop(1, rgba(line, 0.18));
	ctx.beginPath();
	ring(R);
	ctx.moveTo(cx + inner, cy);
	ring(inner);
	ctx.fillStyle = band;
	ctx.fill('evenodd');
	glow(rgba(line, 0.9), dark ? 12 : 4);
	for (const r of [R, inner]) {
		ctx.beginPath();
		ring(r);
		stroke(rgba(line, 0.9), 1.1);
	}
	glow();

	// Occupied arc: sector, lit band and radial boundaries
	const fan = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
	fan.addColorStop(0, rgba(pink, 0.03));
	fan.addColorStop(1, rgba(pink, dark ? 0.2 : 0.16));
	ctx.beginPath();
	ctx.moveTo(cx, cy);
	ring(inner, from, to, true);
	ctx.closePath();
	ctx.fillStyle = fan;
	ctx.fill();
	ctx.beginPath();
	ring(R, from, to, true);
	ring(inner, to, from);
	ctx.closePath();
	ctx.fillStyle = rgba(pink, 0.24);
	ctx.fill();
	glow(rgba(pink, 0.9), dark ? 12 : 4);
	ctx.beginPath();
	ring(R, from, to, true);
	stroke(rgba(pink, 1), 2.4);
	for (const a of [from, to]) {
		segment(cx, cy, cx + R * Math.cos(a), cy + R * cos * Math.sin(a), rgba(pink, 0.9), 1.4);
	}
	glow();

	// Sign dividers and names, lettered in the plane of the band
	for (let i = 0; i < 12; i++) {
		const edgeAngle = (i * 30 + roll) * RAD;
		const ex = Math.cos(edgeAngle);
		const ey = -Math.sin(edgeAngle) * cos;
		segment(cx + inner * ex, cy + inner * ey, cx + R * ex, cy + R * ey, rgba(line, 0.8), 1);
		if (cos < 0.2) continue;
		const a = edgeAngle + 15 * RAD;
		const mid = (R + inner) / 2;
		const up = Math.sin(a) >= 0 ? 1 : -1;
		const sa = Math.sin(a) * up;
		const ca = Math.cos(a) * up;
		ctx.save();
		ctx.transform(sa, ca * cos, -ca, sa * cos, cx + mid * Math.cos(a), cy - mid * Math.sin(a) * cos);
		text(R < 170 ? signs[i].slice(0, 3) : signs[i], 0, 0, font, ink);
		ctx.restore();
	}

	// Orbits and planets
	const main = project(cy, cos, sin, 1, 1);
	for (const p of main) {
		const active = p.i === selected || p.i === hover;
		ctx.beginPath();
		ring(p.r);
		stroke(rgba(line, active ? 0.95 : 0.38), active ? 1.5 : 0.8);
	}
	drawBodies(main, cy, clamp(R * 0.06, 6, 17), glyphSize, [4, top + 2, w - 4, bottom]);
	text(`Arc ${arc.span.toFixed(1)}°`, 10, h - 10, clamp(font, 10, 13), rgba(pink, 1), 'left');

	// Callout for the hovered planet, otherwise the selected one
	const focus = main[hover] ?? main[selected];
	if (focus) {
		const lon = norm(planets[focus.i].lon);
		const label = `${planets[focus.i].name} · ${Math.floor(lon % 30)}° ${signs[Math.floor(lon / 30)]}`;
		const size = clamp(font, 11, 13);
		ctx.font = `600 ${size}px ${UI}`;
		const width = ctx.measureText(label).width + 16;
		const x = clamp(focus.x - width / 2, 4, Math.max(4, w - width - 4));
		const above = focus.y - focus.s - glyphSize - 28;
		const y = above > top ? above : focus.y + focus.s + glyphSize + 6;
		ctx.beginPath();
		ctx.roundRect(x, y, width, 22, 6);
		ctx.fillStyle = theme.halo;
		ctx.fill();
		stroke(rgba(focus.i === selected ? pink : line, 0.9), 1);
		text(label, x + width / 2, y + 11.5, size, ink);
	}

	// Both projections and their glyphs respond; the nearest within 22px wins (44px touch target).
	return (x, y) => {
		let best = -1;
		let limit = 22;
		for (const t of targets) {
			const d = Math.hypot(t.x - x, t.y - y);
			if (d < limit) {
				limit = d;
				best = t.i;
			}
		}
		return best;
	};
}
