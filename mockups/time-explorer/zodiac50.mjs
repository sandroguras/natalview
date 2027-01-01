// zodiac50.mjs: thirteen constellations and twelve signs on a tilted annular disk.
// 0° tropical sits at the left when roll is 0, and longitude increases counterclockwise.
const RAD = Math.PI / 180;
const CAMERA = 3.4;
const GATE = 0.15;
const RIM = 0.03;
export const RING = { sign0: 0.38, sign1: 0.53, planet: 0.66, arc0: 0.78, text: 0.89, arc1: 1 };

const DARK = {
	bg0: '#17244a',
	bg1: '#060a18',
	line: '#d9b872',
	text: '#f3e6c8',
	fill: '#7f9ad8',
	rose: '#f07f9f',
	ray: '#ffd675',
	star: '#fff6dc',
	chip: '#0b1228',
	rim: '#4c4327'
};
const LIGHT = {
	bg0: '#fffbf2',
	bg1: '#ece0c8',
	line: '#8d6634',
	text: '#49351f',
	fill: '#c39a5b',
	rose: '#b93860',
	ray: '#b67a13',
	star: '#7a5a30',
	chip: '#fff9ec',
	rim: '#c8ab7c'
};
const SIZE = { '☉': 1.5, '☽': 1.2, '☿': 0.8, '♃': 1.35, '♄': 1.15, '♇': 0.75 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mod = (v) => ((v % 360) + 360) % 360;
const rgba = (hex, alpha) => {
	const n = parseInt(hex.slice(1), 16);
	return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
};
const bare = (glyph) => String(glyph ?? '').replace(/[\uFE0E\uFE0F]/g, '');
// Ask for the text form so phones do not substitute colour emoji.
const textGlyph = (glyph) => {
	const g = bare(glyph);
	return /^[\u2600-\u27BF]$/.test(g) ? `${g}\uFE0E` : g;
};

/** Height of a planet above the disk; Pluto's 17° still stays close to it. */
export const latHeight = (lat) => (clamp(Number(lat) || 0, -18, 18) / 18) * 0.08;

/** Perspective camera fitted to the canvas. The fit does not depend on roll. */
export function view50(width, height, roll = 0, tilt = 37) {
	const e = clamp(Number.isFinite(tilt) ? tilt : 37, 15, 80) * RAD;
	const turn = Number.isFinite(roll) ? roll : 0;
	const s = Math.sin(e);
	const c = Math.cos(e);
	const unit = (a, r, z) => {
		const y = r * Math.sin(a);
		const f = CAMERA / (CAMERA + y * c - z * s);
		return { x: r * Math.cos(a) * f, up: (y * s + z * c) * f, far: y };
	};
	let side = 0;
	let low = Infinity;
	let high = -Infinity;
	for (let d = 0; d < 360; d += 3) {
		for (const z of [-RIM, GATE]) {
			const p = unit(d * RAD, 1, z);
			side = Math.max(side, Math.abs(p.x));
			low = Math.min(low, p.up);
			high = Math.max(high, p.up);
		}
	}
	const pad = clamp(width * 0.035, 10, 30);
	const scale = Math.max(1, Math.min((width - 2 * pad) / (2 * side), (height - 2 * pad) / (high - low)));
	const cx = width / 2;
	const cy = height / 2 + (scale * (high + low)) / 2;
	const angle = (lon) => (180 + lon + turn) * RAD;
	const polar = (a, r, z = 0) => {
		const p = unit(a, r, z);
		return { x: cx + p.x * scale, y: cy - p.up * scale, far: p.far };
	};
	return {
		scale,
		angle,
		polar,
		at: (lon, r, z = 0) => polar(angle(lon), r, z),
		/** Screen point back to the disk plane, or null above the horizon. */
		inverse(px, py) {
			const up = (cy - py) / scale;
			const den = s * CAMERA - up * c;
			if (!(den > 1e-6)) return null;
			const y = (up * CAMERA) / den;
			const depth = CAMERA + y * c;
			if (!(depth > 1e-6)) return null;
			const x = (((px - cx) / scale) * depth) / CAMERA;
			return { r: Math.hypot(x, y), lon: mod(Math.atan2(y, x) / RAD - 180 - turn) };
		}
	};
}

/** Separate glyph chips from each other and from every bead. */
function placeLabels(beads, font, width, height) {
	const gap = font * 1.25;
	const edge = font * 0.75;
	const labels = beads.map((b, k) => ({
		x: b.x + Math.cos(k * 2.4) * (0.5 + k * 0.4),
		y: b.y - b.radius - font * 0.95 + Math.sin(k * 2.4) * (0.5 + k * 0.4)
	}));
	for (let pass = 0; pass < 200; pass++) {
		let moved = false;
		for (let i = 0; i < labels.length; i++) {
			const a = labels[i];
			for (const b of beads) {
				const need = b.radius + font * 0.65;
				const dx = a.x - b.x;
				const dy = a.y - b.y;
				const d = Math.hypot(dx, dy);
				if (d >= need - 0.01) continue;
				a.x += d ? (dx / d) * (need - d) : 0;
				a.y += d ? (dy / d) * (need - d) : -need;
				moved = true;
			}
			for (let j = i + 1; j < labels.length; j++) {
				const b = labels[j];
				const dx = b.x - a.x;
				const dy = b.y - a.y;
				const d = Math.hypot(dx, dy);
				if (d >= gap - 0.01) continue;
				const push = (gap - d) / 2;
				const ux = d ? dx / d : 1;
				const uy = d ? dy / d : 0;
				a.x -= ux * push;
				a.y -= uy * push;
				b.x += ux * push;
				b.y += uy * push;
				moved = true;
			}
		}
		for (const l of labels) {
			l.x = clamp(l.x, edge, width - edge);
			l.y = clamp(l.y, edge, height - edge);
		}
		if (!moved) break;
	}
	return labels;
}

export function zodiac50(canvas, options = {}) {
	const {
		dark = true,
		arcs = [],
		planets = [],
		signs = [],
		stars = [],
		roll = 0,
		tilt = 37,
		selected = -1,
		hover = -1
	} = options;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w > 0) || !(h > 0)) return () => -1;

	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const bw = Math.round(w * dpr);
	const bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;

	const C = dark ? DARK : LIGHT;
	const view = view50(w, h, roll, tilt);
	const S = view.scale;
	const fine = clamp(S / 420, 0.55, 1.1);
	const base = clamp(S * 0.018, 3.6, 7.5);
	const glyphFont = clamp(S * 0.045, 13, 20);
	const beads = planets.flatMap((p, i) => {
		if (!Number.isFinite(p?.lon)) return [];
		const radius = base * (SIZE[bare(p.glyph)] ?? 1) * (i === selected ? 1.2 : 1);
		return [{ ...view.at(p.lon, RING.planet, latHeight(p.lat)), i, p, radius }];
	});
	const labels = placeLabels(beads, glyphFont, w, h);
	const region = options.center?.region ?? planets[selected]?.region;
	const chosen = region ? arcs.findIndex((a) => a.symbol === region) : -1;

	const reset = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	const trace = (points, close = false) => {
		ctx.beginPath();
		points.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
		if (close) ctx.closePath();
	};
	const stroke = (color, width) => {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
	};
	const fill = (color) => {
		ctx.fillStyle = color;
		ctx.fill();
	};
	const disc = (x, y, r) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
	};
	const glow = (color, blur) => {
		ctx.shadowColor = color;
		ctx.shadowBlur = blur * dpr;
	};
	const noGlow = () => glow('rgba(0,0,0,0)', 0);
	const curve = (a0, a1, r, z = 0) => {
		const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / (2.5 * RAD)));
		return Array.from({ length: n + 1 }, (_, k) => view.polar(a0 + ((a1 - a0) * k) / n, r, z));
	};
	const sector = (lon0, lon1, r0, r1) => {
		const a0 = view.angle(lon0);
		const a1 = view.angle(lon1);
		trace([...curve(a0, a1, r1), ...curve(a1, a0, r0)], true);
	};
	const circle = (r, color, width) => {
		trace(curve(0, Math.PI * 2, r), true);
		stroke(color, width);
	};

	function drawBackground() {
		const g = ctx.createRadialGradient(w / 2, h * 0.48, 0, w / 2, h * 0.48, Math.hypot(w, h) * 0.6);
		g.addColorStop(0, C.bg0);
		g.addColorStop(1, C.bg1);
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
	}

	function drawRings() {
		// The near edge has thickness, which makes the disk read as an object.
		trace([...curve(Math.PI, Math.PI * 2, 1), ...curve(Math.PI * 2, Math.PI, 1, -RIM)], true);
		fill(rgba(C.rim, 0.75));
		stroke(rgba(C.line, 0.4), 0.7 * fine);

		trace(curve(0, Math.PI * 2, RING.arc0), true);
		fill(rgba(C.fill, dark ? 0.045 : 0.06));
		for (let i = 0; i < 12; i++) {
			sector(i * 30, i * 30 + 30, RING.sign0, RING.sign1);
			fill(rgba(C.fill, i % 2 ? 0.08 : 0.17));
			stroke(rgba(C.line, 0.4), 0.7 * fine);
		}
		arcs.forEach((arc, i) => {
			const hot = hover === 10 + i;
			const on = i === chosen;
			sector(arc.start, arc.end, RING.arc0, RING.arc1);
			fill(rgba(on ? C.rose : C.fill, (on ? 0.26 : i % 2 ? 0.1 : 0.19) + (hot ? 0.16 : 0)));
			if (on || hot) glow(on ? C.rose : C.ray, 9);
			stroke(rgba(on ? C.rose : C.line, on || hot ? 0.95 : 0.45), (on || hot ? 1.6 : 0.8) * fine);
			noGlow();
		});
		ctx.beginPath();
		for (let lon = 0; lon < 360; lon += 5) {
			const p = view.at(lon, RING.sign1);
			const q = view.at(lon, RING.sign1 + (lon % 30 ? 0.014 : 0.03));
			ctx.moveTo(p.x, p.y);
			ctx.lineTo(q.x, q.y);
		}
		stroke(rgba(C.line, 0.6), 0.8 * fine);
		circle(RING.planet, rgba(C.line, 0.25), 0.7 * fine);
		glow(C.line, dark ? 8 : 3);
		for (const r of [RING.sign0, RING.sign1, RING.arc0, RING.arc1]) {
			circle(r, rgba(C.line, 0.85), 1.1 * fine);
		}
		noGlow();
	}

	// Latitude moves a star across the ring: north outward, south toward the Earth.
	function drawStars() {
		for (const star of stars) {
			if (!Number.isFinite(star?.lon) || !Number.isFinite(star.lat)) continue;
			const p = view.at(star.lon, Math.max(0, RING.text + star.lat * 0.0098));
			if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue;
			const mag = Number.isFinite(star.mag) ? star.mag : 5;
			const size = clamp((6.5 - mag) * 0.27, 0.35, 1.9) * clamp(fine * 1.2, 0.75, 1.2);
			const alpha = clamp(0.95 - mag * 0.11, 0.22, 0.95);
			if (mag < 1.6) {
				disc(p.x, p.y, size * 2.6);
				fill(rgba(C.star, 0.13));
			}
			disc(p.x, p.y, size);
			fill(rgba(C.star, alpha));
		}
	}

	// Each letter gets the local slope of the disk, so names lie on the ring.
	function drawArcName(arc, i) {
		const mid = view.angle((arc.start + arc.end) / 2);
		const room = (arc.end - arc.start) * RAD * RING.text * S * 0.86;
		const size = clamp(S * 0.06, 10, 19);
		const accent = i === chosen;
		const setFont = (px) => {
			ctx.font = `${accent || hover === 10 + i ? 600 : 500} ${px}px Georgia, "Times New Roman", serif`;
		};
		const measure = (text, px) => {
			setFont(px);
			const letters = Array.from(text, (ch) => ({ ch, w: ctx.measureText(ch).width + px * 0.04 }));
			return { letters, total: letters.reduce((sum, l) => sum + l.w, 0) };
		};
		let run = measure(arc.name, size);
		if (run.total > room && size * 0.85 >= 9.5) run = measure(arc.name, size * 0.85);
		if (run.total > room) {
			run = measure(arc.symbol, size);
			if (run.total > room) run = measure(arc.symbol, clamp((size * room) / run.total, 8, size));
		}
		const dir = Math.sin(mid) > 0 ? -1 : 1; // far side reads the other way round
		const step = 0.004;
		let along = -run.total / 2;
		ctx.fillStyle = accent ? C.rose : rgba(C.text, hover === 10 + i ? 1 : 0.88);
		for (const { ch, w: advance } of run.letters) {
			const a = mid + (dir * (along + advance / 2)) / (S * RING.text);
			along += advance;
			const p = view.polar(a, RING.text);
			const t0 = view.polar(a - step, RING.text);
			const t1 = view.polar(a + step, RING.text);
			const r0 = view.polar(a, RING.text - step);
			const r1 = view.polar(a, RING.text + step);
			const ku = (dir * dpr) / (2 * step * RING.text * S);
			const kv = (dir * dpr) / (2 * step * S);
			const flat = Math.hypot(r1.x - r0.x, r1.y - r0.y) / (2 * step * S);
			const lift = clamp(0.85 / flat, 1, 1.5); // keep letters legible at low tilt
			ctx.setTransform(
				(t1.x - t0.x) * ku,
				(t1.y - t0.y) * ku,
				(r1.x - r0.x) * kv * lift,
				(r1.y - r0.y) * kv * lift,
				p.x * dpr,
				p.y * dpr
			);
			ctx.fillText(ch, 0, 0);
		}
		reset();
	}

	function drawSigns() {
		ctx.font = `${clamp(S * 0.062, 10, 25)}px "Noto Sans Symbols 2", "Apple Symbols", "Segoe UI Symbol", serif`;
		ctx.fillStyle = rgba(C.line, 0.95);
		signs.slice(0, 12).forEach((glyph, i) => {
			const p = view.at(i * 30 + 15, (RING.sign0 + RING.sign1) / 2);
			ctx.fillText(textGlyph(glyph), p.x, p.y);
		});
	}

	function drawRay() {
		const bead = beads.find((b) => b.i === selected);
		if (!bead) return;
		const o = view.polar(0, 0);
		const end = view.at(bead.p.lon, RING.arc1);
		trace([o, bead]);
		stroke(rgba(C.ray, 0.18), 7 * fine);
		glow(C.ray, 12);
		stroke(rgba(C.ray, 0.95), 1.7 * fine);
		noGlow();
		// A dashed end means the planet is in a constellation outside the thirteen.
		ctx.setLineDash(chosen < 0 ? [3, 4] : []);
		trace([bead, end]);
		stroke(rgba(C.ray, 0.6), 1.1 * fine);
		ctx.setLineDash([]);
	}

	function drawGate(lon, r0, r1, height, color, strength) {
		const at = (u, v) => view.at(lon, r0 + (r1 - r0) * u, height * v);
		const foot = at(0.5, 0);
		const head = at(0.5, 1);
		const g = ctx.createLinearGradient(foot.x, foot.y, head.x, head.y);
		g.addColorStop(0, rgba(color, 0.3 * strength));
		g.addColorStop(1, rgba(color, 0.05 * strength));
		trace([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], true);
		fill(g);
		stroke(rgba(color, 0.6 * strength), 0.8 * fine);
		ctx.beginPath();
		for (const t of [0.25, 0.5, 0.75]) {
			for (const [p, q] of [
				[at(t, 0), at(t, 1)],
				[at(0, t), at(1, t)]
			]) {
				ctx.moveTo(p.x, p.y);
				ctx.lineTo(q.x, q.y);
			}
		}
		stroke(rgba(color, 0.3 * strength), 0.5 * fine);
	}

	function drawEarth() {
		const { x, y } = view.polar(0, 0);
		const r = clamp(S * 0.052, 7, 22);
		const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
		g.addColorStop(0, '#b9e4ff');
		g.addColorStop(0.45, '#3f86c6');
		g.addColorStop(1, '#0f2c5c');
		glow('#6db7f2', dark ? 16 : 7);
		disc(x, y, r);
		fill(g);
		noGlow();
		ctx.save();
		disc(x, y, r);
		ctx.clip();
		for (const [dx, dy, rx, ry, turn] of [
			[-0.38, -0.3, 0.36, 0.24, 0.5],
			[-0.12, 0.38, 0.17, 0.34, -0.3],
			[0.52, -0.08, 0.27, 0.44, 0.25]
		]) {
			ctx.beginPath();
			ctx.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, turn, 0, Math.PI * 2);
			fill('rgba(126,184,128,0.72)');
		}
		ctx.restore();
		disc(x, y, r);
		stroke('rgba(205,235,255,0.6)', 0.8);
	}

	function drawBead({ x, y, radius: r, i, p }) {
		const color = p.color || C.line;
		const foot = view.at(p.lon, RING.planet);
		trace([foot, { x, y }]);
		stroke(rgba(C.line, 0.55), 0.8 * fine);
		disc(foot.x, foot.y, 1.2);
		fill(rgba(C.line, 0.6));
		const saturn = bare(p.glyph) === '♄';
		const ring = (from, to) => {
			ctx.beginPath();
			ctx.ellipse(x, y, r * 2.05, r * 0.68, -0.35, from, to);
			stroke(color, Math.max(1.1, r * 0.27));
		};
		if (saturn) ring(Math.PI, Math.PI * 2);
		glow(color, i === selected || i === hover ? 20 : dark ? 11 : 5);
		disc(x, y, r);
		fill(color);
		noGlow();
		const shade = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
		shade.addColorStop(0, 'rgba(255,255,255,0.8)');
		shade.addColorStop(0.4, 'rgba(255,255,255,0.08)');
		shade.addColorStop(1, 'rgba(0,0,0,0.38)');
		fill(shade);
		if (saturn) ring(0, Math.PI);
		if (i === selected || i === hover) {
			disc(x, y, r + 4);
			stroke(rgba(C.ray, i === selected ? 0.95 : 0.65), 1.3);
		}
	}

	function drawLabels() {
		beads.forEach((b, k) => {
			trace([b, labels[k]]);
			stroke(rgba(C.line, 0.4), 0.7);
		});
		ctx.font = `${glyphFont}px "Noto Sans Symbols 2", "Apple Symbols", "Segoe UI Symbol", serif`;
		beads.forEach((b, k) => {
			const l = labels[k];
			const active = b.i === selected || b.i === hover;
			disc(l.x, l.y, glyphFont * 0.62);
			fill(rgba(C.chip, 0.86));
			stroke(active ? C.ray : rgba(C.line, 0.3), active ? 1.4 : 0.6);
			ctx.fillStyle = b.p.color || C.text;
			ctx.fillText(textGlyph(b.p.glyph), l.x, l.y);
		});
	}

	ctx.save();
	reset();
	ctx.clearRect(0, 0, w, h);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	drawBackground();
	drawRings();
	drawStars();
	arcs.forEach(drawArcName);
	drawSigns();
	drawRay();

	// Upright things share one far-to-near queue.
	const queue = beads.map((b) => ({ far: b.far, draw: () => drawBead(b) }));
	queue.push({ far: 0, draw: drawEarth });
	for (let i = 0; i < 12; i++) {
		const far = view.at(i * 30, (RING.sign0 + RING.sign1) / 2).far;
		queue.push({
			far,
			draw: () => drawGate(i * 30, RING.sign0, RING.sign1, GATE * 0.4, C.line, 0.6)
		});
	}
	arcs.forEach((arc, i) => {
		const before = (i + arcs.length - 1) % arcs.length;
		const rose = chosen >= 0 && (i === chosen || before === chosen);
		const hot = hover === 10 + i || hover === 10 + before;
		queue.push({
			far: view.at(arc.start, RING.text).far,
			draw: () => drawGate(arc.start, RING.arc0, RING.arc1, GATE, rose ? C.rose : C.line, rose || hot ? 1.5 : 1)
		});
	});
	queue.sort((a, b) => b.far - a.far).forEach((item) => item.draw());
	drawLabels();
	ctx.restore();

	return function hit(x, y) {
		if (!(x >= 0 && x <= w && y >= 0 && y <= h)) return -1;
		let best = -1;
		let nearest = Infinity;
		beads.forEach((b, k) => {
			const bead = Math.hypot(x - b.x, y - b.y);
			const label = Math.hypot(x - labels[k].x, y - labels[k].y);
			const d = Math.min(
				bead <= Math.max(b.radius + 6, 12) ? bead : Infinity,
				label <= Math.max(glyphFont * 0.75, 11) ? label : Infinity
			);
			if (d < nearest) {
				nearest = d;
				best = b.i;
			}
		});
		if (best >= 0) return best;
		const p = view.inverse(x, y);
		if (!p || p.r < RING.arc0 || p.r > RING.arc1) return -1;
		const i = arcs.findIndex((a) => mod(p.lon - a.start) < a.end - a.start);
		return i < 0 ? -1 : 10 + i;
	};
}
