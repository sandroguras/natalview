// lifetime54.mjs
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const YEAR = 365.2425;
const yearAt54 = (jd) => new Date(Math.round((jd - 2440587.5) * 86400000)).getUTCFullYear();
const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const GLYPHS = '"Noto Sans Symbols 2", "Apple Symbols", "Segoe UI Symbol", serif';

const DARK = {
	sky0: [24, 37, 78],
	sky1: [6, 10, 28],
	ink: [240, 230, 206],
	muted: [154, 165, 202],
	gold: [255, 205, 110],
	pink: [255, 128, 178],
	moon: [172, 207, 255],
	line: [124, 150, 218],
	globe0: [38, 62, 120],
	globe1: [8, 14, 38],
	land: [228, 206, 152],
	site: [130, 255, 226],
	paper: [10, 16, 40]
};
const LIGHT = {
	sky0: [255, 252, 243],
	sky1: [240, 230, 208],
	ink: [66, 46, 24],
	muted: [124, 98, 66],
	gold: [176, 116, 22],
	pink: [190, 58, 112],
	moon: [70, 100, 158],
	line: [150, 122, 80],
	globe0: [255, 253, 246],
	globe1: [228, 212, 180],
	land: [122, 84, 38],
	site: [0, 122, 108],
	paper: [255, 251, 240]
};

const GRID = [];
for (let lng = -180; lng < 180; lng += 30) {
	const line = [];
	for (let lat = -90; lat <= 90; lat += 5) line.push([lng, lat]);
	GRID.push(line);
}
for (let lat = -60; lat <= 60; lat += 30) GRID.push(parallel(lat));
const EQUATOR = parallel(0);

function parallel(lat) {
	const line = [];
	for (let lng = -180; lng <= 180; lng += 5) line.push([lng, lat]);
	return line;
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const tone = (rgb, alpha = 1) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
const isPlace = (p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);

/** Orthographic unit projection: x right, y up, z towards the viewer. */
export function globe54(roll, tilt) {
	const t = clamp(tilt, -85, 85) * RAD;
	const sinT = Math.sin(t);
	const cosT = Math.cos(t);
	return (lng, lat) => {
		const l = (lng - roll) * RAD;
		const p = lat * RAD;
		const c = Math.cos(p);
		const s = Math.sin(p);
		const forward = c * Math.cos(l);
		return [c * Math.sin(l), cosT * s - sinT * forward, sinT * s + cosT * forward];
	};
}

/** Shared cylinder and globe geometry, in CSS pixels. */
export function layout54(width, height, start, end) {
	const small = width < 380;
	const side = small ? 32 : 46;
	const above = 38;
	const band = small ? 15 : 20;
	const below = band + 20;
	const room = height - above - below;
	const r = Math.max(8, Math.min((width - side * 2) / 3.3, room / 3.324));
	const cx = width / 2;
	const cy = above + room / 2;
	const radius = r * 1.65;
	const depth = radius * 0.28;
	const top = cy - r * 1.2;
	const base = cy + r * 1.2;
	const span = Math.max(end - start, 1);
	const yAt = (jd) => base - ((jd - start) / span) * (base - top);
	const place = (lon, jd, roll) => {
		const a = (lon - roll) * RAD;
		const z = Math.cos(a);
		return { x: cx + Math.sin(a) * radius, y: yAt(jd) + z * depth, z };
	};
	return { small, band, r, cx, cy, radius, depth, top, base, span, yAt, place };
}

/** Great-circle samples between two [longitude, latitude] places. */
function greatCircle(a, b, count = 48) {
	const vector = ([lng, lat]) => {
		const c = Math.cos(lat * RAD);
		return [c * Math.cos(lng * RAD), c * Math.sin(lng * RAD), Math.sin(lat * RAD)];
	};
	const u = vector(a);
	const v = vector(b);
	const angle = Math.acos(clamp(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1));
	const sine = Math.sin(angle);
	if (sine < 1e-6) return [a, b];
	return Array.from({ length: count + 1 }, (_, i) => {
		const f = Math.sin((1 - i / count) * angle) / sine;
		const g = Math.sin((i / count) * angle) / sine;
		const [x, y, z] = u.map((n, k) => n * f + v[k] * g);
		return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
	});
}

export function lifetime54(canvas, options) {
	const { roll, tilt, dark, selected, hover, lat, lng, start, end, at } = options;
	const { events = [], land = [], points = [], signs = [] } = options;
	const W = canvas.clientWidth || 640;
	const H = canvas.clientHeight || W;
	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const bw = Math.round(W * dpr);
	const bh = Math.round(H * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;

	const ctx = canvas.getContext('2d');
	const C = dark ? DARK : LIGHT;
	const G = layout54(W, H, start, end);
	const project = globe54(roll, tilt);
	const toScreen = (q) => [G.cx + q[0] * G.r, G.cy - q[1] * G.r];
	const size = G.small ? 9 : 10.5;

	const dots = [];
	events.forEach((event, index) => {
		if (!(event.jd >= start && event.jd <= end) || !Number.isFinite(event.lon)) return;
		const p = G.place(event.lon, event.jd, roll);
		const hidden = p.z < 0 && Math.hypot(p.x - G.cx, p.y - G.cy) < G.r;
		dots.push({ ...p, index, event, hidden });
	});
	const chosen = dots.find((dot) => dot.index === selected);
	const hovered = dots.find((dot) => dot.index === hover && dot !== chosen);
	const colorOf = (event) => (event.lunar ? C.moon : /annular/i.test(event.kind ?? '') ? C.pink : C.gold);

	function stroke(color, alpha, width) {
		ctx.strokeStyle = tone(color, alpha);
		ctx.lineWidth = width;
		ctx.stroke();
	}
	function glow(color, alpha, width) {
		stroke(color, alpha * 0.1, width * 7);
		stroke(color, alpha * 0.24, width * 3);
		stroke(color, alpha, width);
	}
	function disc(x, y, radius, color, alpha) {
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, TAU);
		ctx.fillStyle = tone(color, alpha);
		ctx.fill();
	}
	function ring(x, y, radius, color, alpha, width) {
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, TAU);
		stroke(color, alpha, width);
	}
	function segment(x1, y1, x2, y2) {
		ctx.beginPath();
		ctx.moveTo(x1, y1);
		ctx.lineTo(x2, y2);
	}
	function hoop(y, front) {
		ctx.beginPath();
		ctx.ellipse(G.cx, y, G.radius, G.depth, 0, front ? 0 : Math.PI, front ? Math.PI : TAU);
	}
	function type(px, align, weight = 500, family = FONT) {
		ctx.font = `${weight} ${px}px ${family}`;
		ctx.textAlign = align;
		ctx.textBaseline = 'middle';
	}

	// Adds the visible (side 1) or rear (side -1) part of a line, cut exactly at the limb.
	function trace(line, side = 1) {
		let previous = null;
		for (const place of line) {
			if (!isPlace(place)) {
				previous = null;
				continue;
			}
			const q = project(place[0], place[1]);
			const seen = q[2] * side >= 0;
			if (previous && seen !== previous[2] * side >= 0) {
				const f = previous[2] / (previous[2] - q[2]);
				const x = previous[0] + (q[0] - previous[0]) * f;
				const y = previous[1] + (q[1] - previous[1]) * f;
				const n = Math.hypot(x, y) || 1;
				const edge = toScreen([x / n, y / n]);
				if (seen) ctx.moveTo(...edge);
				else ctx.lineTo(...edge);
			}
			if (seen) {
				if (previous) ctx.lineTo(...toScreen(q));
				else ctx.moveTo(...toScreen(q));
			}
			previous = q;
		}
	}
	function traceAll(lines, side) {
		ctx.beginPath();
		for (const line of lines) trace(line, side);
	}

	function drawSky() {
		const sky = ctx.createRadialGradient(G.cx, G.cy, 0, G.cx, G.cy, Math.hypot(W, H) * 0.6);
		sky.addColorStop(0, tone(C.sky0));
		sky.addColorStop(1, tone(C.sky1));
		ctx.fillStyle = sky;
		ctx.fillRect(0, 0, W, H);
		if (!dark) return;
		for (let i = 1; i <= 90; i++) {
			const x = (i * 0.754877666) % 1;
			const y = (i * 0.569840291) % 1;
			disc(x * W, y * H, 0.35 + (i % 4) * 0.18, C.ink, 0.12 + (i % 5) * 0.06);
		}
	}

	const pixelsPerYear = ((G.base - G.top) * YEAR) / G.span;
	const minor = STEPS.find((n) => n * pixelsPerYear >= 7) ?? STEPS.at(-1);
	const major = STEPS.find((n) => n % minor === 0 && n * pixelsPerYear >= 28) ?? STEPS.at(-1);
	const years = [];
	for (let y = Math.ceil(yearAt54(start) / minor) * minor; ; y += minor) {
		const jd = Date.UTC(y, 0, 1) / 86400000 + 2440587.5;
		if (jd < start) continue;
		if (!(jd <= end)) break;
		years.push({ year: y, y: G.yAt(jd), major: y % major === 0 });
	}
	const now = Number.isFinite(at) ? G.yAt(clamp(at, start, Math.max(start, end))) : null;

	function drawWall(front) {
		const strength = front ? 1 : 0.5;
		for (const tick of years) {
			hoop(tick.y, front);
			stroke(C.line, (tick.major ? 0.3 : 0.12) * strength, tick.major ? 0.8 : 0.5);
		}
		for (const y of [G.top, G.base]) {
			hoop(y, front);
			glow(C.gold, 0.7 * strength, 1);
		}
		for (let lon = 0; lon < 360; lon += 30) {
			const p = G.place(lon, start, roll);
			if (p.z >= 0 !== front) continue;
			segment(p.x, p.y, p.x, p.y - (G.base - G.top));
			stroke(C.line, 0.16 * strength, 0.6);
		}
		for (const point of points) {
			if (!Number.isFinite(point.lon)) continue;
			const p = G.place(point.lon, start, roll);
			if (p.z >= 0 !== front) continue;
			const upper = p.y - (G.base - G.top);
			const fade = ctx.createLinearGradient(0, upper, 0, p.y);
			fade.addColorStop(0, tone(C.gold, 0.1 * strength));
			fade.addColorStop(1, tone(C.gold, 0.65 * strength));
			segment(p.x, upper, p.x, p.y);
			ctx.strokeStyle = fade;
			ctx.lineWidth = 1;
			ctx.stroke();
			disc(p.x, p.y, 1.8, C.gold, 0.9 * strength);
		}
		if (now !== null) {
			hoop(now, front);
			glow(C.site, front ? 0.95 : 0.45, 1.3);
		}
	}

	function drawGlass() {
		const glass = ctx.createLinearGradient(G.cx - G.radius, 0, G.cx + G.radius, 0);
		glass.addColorStop(0, tone(C.line, 0.2));
		glass.addColorStop(0.16, tone(C.line, 0.05));
		glass.addColorStop(0.24, tone(C.ink, dark ? 0.06 : 0.03));
		glass.addColorStop(0.32, tone(C.line, 0.02));
		glass.addColorStop(0.8, tone(C.line, 0.03));
		glass.addColorStop(1, tone(C.line, 0.18));
		ctx.beginPath();
		ctx.ellipse(G.cx, G.top, G.radius, G.depth, 0, Math.PI, 0, true);
		ctx.lineTo(G.cx + G.radius, G.base);
		ctx.ellipse(G.cx, G.base, G.radius, G.depth, 0, 0, Math.PI);
		ctx.closePath();
		ctx.fillStyle = glass;
		ctx.fill();
		for (const x of [G.cx - G.radius, G.cx + G.radius]) {
			segment(x, G.top, x, G.base);
			stroke(C.line, 0.5, 0.8);
		}
	}

	function drawGlobe() {
		const halo = ctx.createRadialGradient(G.cx, G.cy, G.r * 0.9, G.cx, G.cy, G.r * 1.3);
		halo.addColorStop(0, tone(C.gold, dark ? 0.26 : 0.18));
		halo.addColorStop(1, tone(C.gold, 0));
		ctx.beginPath();
		ctx.arc(G.cx, G.cy, G.r * 1.3, 0, TAU);
		ctx.fillStyle = halo;
		ctx.fill();
		const lightX = G.cx - G.r * 0.35;
		const lightY = G.cy - G.r * 0.4;
		const body = ctx.createRadialGradient(lightX, lightY, G.r * 0.05, G.cx, G.cy, G.r);
		body.addColorStop(0, tone(C.globe0, 0.88));
		body.addColorStop(1, tone(C.globe1, 0.9));
		ctx.beginPath();
		ctx.arc(G.cx, G.cy, G.r, 0, TAU);
		ctx.fillStyle = body;
		ctx.fill();
		traceAll(GRID, -1);
		stroke(C.line, 0.1, 0.5);
		traceAll(GRID, 1);
		stroke(C.line, 0.34, 0.6);
		traceAll([EQUATOR], 1);
		stroke(C.gold, 0.4, 0.8);
		traceAll(land, 1);
		stroke(C.land, 0.14, 3);
		stroke(C.land, 0.85, G.small ? 0.7 : 0.95);
		ring(G.cx, G.cy, G.r, C.gold, 0.16, 4);
		ring(G.cx, G.cy, G.r, C.gold, 0.8, 0.9);
	}

	function drawTracks() {
		ctx.save();
		if (dark) ctx.globalCompositeOperation = 'lighter';
		for (const color of [C.gold, C.pink]) {
			for (const contact of [false, true]) {
				const lines = dots
					.filter((d) => d !== chosen && d !== hovered && d.event.track?.length > 1)
					.filter((d) => colorOf(d.event) === color && Boolean(d.event.contact) === contact)
					.map((d) => d.event.track);
				if (!lines.length) continue;
				traceAll(lines, 1);
				const density = Math.min(1, Math.sqrt((G.small ? 8 : 26) / lines.length));
				glow(color, density * (contact ? 0.6 : 0.32), contact ? 1 : 0.75);
			}
		}
		for (const dot of [hovered, chosen]) {
			if (!dot || !(dot.event.track?.length > 1)) continue;
			traceAll([dot.event.track], 1);
			glow(colorOf(dot.event), dot === chosen ? 1 : 0.8, dot === chosen ? 2 : 1.4);
		}
		ctx.restore();
	}

	function drawSite() {
		const site = [lng, lat];
		const nearest = chosen?.event.nearest;
		if (isPlace(nearest)) {
			if (isPlace(site)) {
				traceAll([greatCircle(site, nearest)], 1);
				glow(C.site, 0.95, 1.3);
			}
			const q = project(nearest[0], nearest[1]);
			if (q[2] >= 0) {
				const [x, y] = toScreen(q);
				const color = colorOf(chosen.event);
				segment(chosen.x, chosen.y, x, y);
				stroke(color, 0.3, 0.7);
				disc(x, y, 7, color, 0.22);
				disc(x, y, 2.6, C.ink, 1);
				ring(x, y, 5, color, 1, 1.2);
			}
		}
		if (!isPlace(site)) return;
		const q = project(lng, lat);
		if (q[2] < 0) return;
		const [x, y] = toScreen(q);
		disc(x, y, 9, C.site, 0.14);
		ring(x, y, 6, C.site, 0.65, 1);
		disc(x, y, 2.7, C.site, 1);
	}

	function drawDot(dot) {
		const color = colorOf(dot.event);
		const strength = dot.z >= 0 ? 1 : 0.42;
		const radius = (G.small ? 1.7 : 2.3) + (dot.event.contact ? 0.9 : 0);
		disc(dot.x, dot.y, radius * 2.3, color, 0.18 * strength);
		disc(dot.x, dot.y, radius, color, strength);
		if (dot.event.contact) ring(dot.x, dot.y, radius + 2.6, color, 0.8 * strength, 0.9);
	}
	function drawFocus(dot, main) {
		const color = colorOf(dot.event);
		disc(dot.x, dot.y, main ? 14 : 10, color, 0.16);
		disc(dot.x, dot.y, main ? 8 : 6, color, 0.3);
		disc(dot.x, dot.y, main ? 4.4 : 3.6, color, 1);
		disc(dot.x, dot.y, 1.5, C.paper, 1);
		ring(dot.x, dot.y, main ? 8.5 : 6.5, color, 1, main ? 1.5 : 1);
	}

	function drawBase() {
		for (const front of [false, true]) {
			for (let i = 0; i < Math.min(signs.length, 12); i++) {
				const edge = G.place(i * 30, start, roll);
				if (front && edge.z >= 0) {
					segment(edge.x, edge.y, edge.x, edge.y + G.band);
					stroke(C.gold, 0.4, 0.7);
				}
				const p = G.place(i * 30 + 15, start, roll);
				if (p.z >= 0 !== front) continue;
				const glyph = String(signs[i]);
				ctx.save();
				ctx.translate(p.x, p.y + G.band / 2 + 0.5);
				ctx.scale(Math.max(0.4, Math.abs(p.z)), 1);
				type(G.small ? 11 : 15, 'center', 500, GLYPHS);
				ctx.fillStyle = tone(C.gold, front ? 0.95 : 0.24);
				// Variation selector 15 keeps phones from drawing the signs as emoji.
				ctx.fillText(/^[\u2648-\u2653]$/.test(glyph) ? `${glyph}\uFE0E` : glyph, 0, 0);
				ctx.restore();
			}
		}
		hoop(G.base + G.band, true);
		stroke(C.gold, 0.45, 0.8);
	}

	function drawScale() {
		const left = G.cx - G.radius;
		for (const tick of years) {
			segment(left - (tick.major ? 6 : 3), tick.y, left, tick.y);
			stroke(C.gold, tick.major ? 0.8 : 0.35, 0.8);
			if (!tick.major) continue;
			type(size, 'right');
			ctx.fillStyle = tone(C.muted);
			ctx.fillText(String(tick.year), left - 8, tick.y);
		}
		if (now === null) return;
		const right = G.cx + G.radius;
		segment(right, now, right + 5, now);
		stroke(C.site, 1, 1.2);
		type(size, 'left', 700);
		ctx.fillStyle = tone(C.site);
		const year = yearAt54(clamp(at, start, Math.max(start, end)));
		ctx.fillText(String(year), right + 7, now);
	}

	function drawNames() {
		const used = [];
		type(size, 'center');
		const front = points
			.filter((point) => point.name && Number.isFinite(point.lon))
			.map((point) => ({ name: String(point.name), ...G.place(point.lon, start, roll) }))
			.filter((p) => p.z > 0.15)
			.sort((a, b) => b.z - a.z);
		for (const p of front) {
			const half = ctx.measureText(p.name).width / 2 + 3;
			const y = p.y + G.band + 9;
			if (p.x - half < 2 || p.x + half > W - 2) continue;
			if (used.some((u) => Math.abs(u.x - p.x) < u.half + half && Math.abs(u.y - y) < 12)) continue;
			used.push({ x: p.x, y, half });
			ctx.fillStyle = tone(C.ink, 0.88);
			ctx.fillText(p.name, p.x, y);
		}
	}

	function drawLabel(dot, main) {
		if (!dot.event.label) return;
		const color = colorOf(dot.event);
		const px = main ? (G.small ? 11 : 13) : size;
		const height = main ? 24 : 19;
		type(px, 'center', main ? 650 : 550);
		let text = String(dot.event.label);
		if (ctx.measureText(text).width > W - 32) {
			while (text.length > 1 && ctx.measureText(`${text}…`).width > W - 32) text = text.slice(0, -1);
			text = `${text.trimEnd()}…`;
		}
		const width = Math.min(W - 12, ctx.measureText(text).width + 18);
		const x = clamp(dot.x, width / 2 + 6, W - width / 2 - 6);
		const y = main ? 6 : Math.max(34, dot.y - 14 - height);
		if (main) {
			segment(dot.x, dot.y - 9, clamp(dot.x, x - width / 2 + 6, x + width / 2 - 6), y + height);
			glow(color, 0.85, 0.8);
		}
		ctx.beginPath();
		if (ctx.roundRect) ctx.roundRect(x - width / 2, y, width, height, 6);
		else ctx.rect(x - width / 2, y, width, height);
		ctx.fillStyle = tone(C.paper, 0.94);
		ctx.fill();
		stroke(color, main ? 0.9 : 0.5, 1);
		ctx.fillStyle = tone(C.ink);
		ctx.fillText(text, x, y + height / 2 + 0.5);
	}

	ctx.setTransform(bw / W, 0, 0, bh / H, 0, 0);
	ctx.clearRect(0, 0, W, H);
	ctx.save();
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	drawSky();
	if (now !== null) {
		ctx.beginPath();
		ctx.ellipse(G.cx, now, G.radius, G.depth, 0, 0, TAU);
		ctx.fillStyle = tone(C.site, 0.05);
		ctx.fill();
	}
	const quiet = dots.filter((dot) => dot !== chosen && dot !== hovered);
	drawWall(false);
	quiet.filter((dot) => dot.z < 0).forEach(drawDot);
	drawGlobe();
	drawTracks();
	drawGlass();
	drawWall(true);
	drawBase();
	drawScale();
	drawNames();
	quiet.filter((dot) => dot.z >= 0).forEach(drawDot);
	drawSite();
	if (hovered) drawFocus(hovered, false);
	if (chosen) drawFocus(chosen, true);
	if (hovered) drawLabel(hovered, false);
	if (chosen) drawLabel(chosen, true);
	ctx.restore();

	return function hit(x, y) {
		let best = 14;
		let index = -1;
		for (const dot of dots) {
			// The globe covers these; the selected dot is drawn over it and stays reachable.
			if (dot.hidden && dot !== chosen) continue;
			const distance = Math.hypot(dot.x - x, dot.y - y) + (dot.z < 0 ? 5 : 0);
			if (distance < best) {
				best = distance;
				index = dot.index;
			}
		}
		return index;
	};
}
