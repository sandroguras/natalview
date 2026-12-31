// prism44.mjs
// NatalView V44: planet light prism. All colours are illustrative, not measured spectra.
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const CAPTION = 24;
const FONT = 'system-ui, sans-serif';
const GLYPH = '"Noto Sans Symbols 2", "Apple Symbols", "Segoe UI Symbol", serif';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const mod = (v) => ((v % 360) + 360) % 360;
const hash = (i, k) => {
	const s = Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453;
	return s - Math.floor(s);
};
// Compress magnitudes so the Sun does not hide Pluto.
const glow = (mag) => clamp(0.62 - num(mag, 6) * 0.028, 0.25, 1);

/** Spread longitudes to a minimum cyclic gap in degrees, keeping zodiac order. */
export function separate44(lons, gap) {
	const n = lons.length;
	const g = Math.min(gap, 340 / Math.max(1, n));
	const order = lons.map((lon, i) => ({ i, a: mod(num(lon, 0)) }));
	order.sort((p, q) => p.a - q.a || p.i - q.i);
	for (let pass = 0; pass < 400; pass++) {
		let moved = false;
		for (let k = 0; k < n; k++) {
			const p = order[k];
			const q = order[(k + 1) % n];
			const push = (g - (q.a + (k === n - 1 ? 360 : 0) - p.a)) / 2;
			if (push > 1e-6) {
				p.a -= push;
				q.a += push;
				moved = true;
			}
		}
		if (!moved) break;
	}
	const out = [];
	for (const { i, a } of order) out[i] = mod(a);
	return out;
}

/** Shared by drawing and hit testing. Aries 0° is at the left; longitude runs anticlockwise. */
export function layout44(W, H, { roll, tilt, planets }) {
	const turn = mod(num(roll, 0));
	const s = Math.sin(clamp(num(tilt, 55), 15, 80) * RAD);
	const flat = Math.max(0.62, s); // badges float on a rounder orbit, so a low tilt stays usable
	const cx = W / 2;
	const cy = (H - CAPTION) / 2;
	const R = Math.max(40, Math.min(W / 2 - 8, (cy - 8) / flat));
	const r = clamp(R * 0.075, 10, 20);
	const gap = Math.min(34, (2 * r + 5) / (0.7 * R * flat) / RAD);
	const at = (lon, k, squash = s) => {
		const a = (180 + lon + turn) * RAD;
		return { x: cx + Math.cos(a) * R * k, y: cy - Math.sin(a) * R * k * squash };
	};
	const shown = separate44(
		planets.map((p) => p.lon),
		gap
	);
	const badges = planets.map((p, i) => ({
		i,
		r,
		shown: shown[i],
		...at(shown[i], 0.7, flat),
		pin: at(mod(num(p.lon, 0)), 0.87)
	}));
	return { cx, cy, R, r, s, flat, gap, turn, at, badges };
}

export const spectrumX44 = (nm, x0, x1) => x0 + ((nm - 380) / 370) * (x1 - x0);

function nmColor(w) {
	let c = [1, 0, 0];
	if (w < 440) c = [(440 - w) / 60, 0, 1];
	else if (w < 490) c = [0, (w - 440) / 50, 1];
	else if (w < 510) c = [0, 1, (510 - w) / 20];
	else if (w < 580) c = [(w - 510) / 70, 1, 0];
	else if (w < 645) c = [1, (645 - w) / 65, 0];
	const edge = w < 420 ? 0.3 + (0.7 * (w - 380)) / 40 : w > 700 ? 0.3 + (0.7 * (750 - w)) / 50 : 1;
	return `rgb(${c.map((v) => Math.round(255 * Math.pow(clamp(v * edge, 0, 1), 0.8))).join(',')})`;
}

const palette = (dark) =>
	dark
		? {
				bg: '#071126',
				mid: '#142449',
				ink: '#f7edcf',
				gold: '#d9b765',
				soft: '#9b8350',
				face: '#0d1a38',
				blend: 'lighter',
				L: 58
			}
		: {
				bg: '#f3ead8',
				mid: '#fffaf0',
				ink: '#3b2a18',
				gold: '#94662c',
				soft: '#b99a6b',
				face: '#fffaf0',
				blend: 'multiply',
				L: 60
			};

function disc(c, x, y, r, fill, alpha = 1) {
	c.globalAlpha = clamp(alpha, 0, 1);
	c.fillStyle = fill;
	c.beginPath();
	c.arc(x, y, r, 0, TAU);
	c.fill();
	c.globalAlpha = 1;
}

function poly(c, pts, fill, stroke) {
	c.beginPath();
	pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
	c.closePath();
	if (fill) {
		c.fillStyle = fill;
		c.fill();
	}
	if (stroke) {
		c.strokeStyle = stroke;
		c.stroke();
	}
}

function label(c, text, x, y, color, halo) {
	c.lineJoin = 'round';
	c.lineWidth = 3;
	c.strokeStyle = halo;
	c.strokeText(text, x, y);
	c.fillStyle = color;
	c.fillText(text, x, y);
}

function backdrop(c, W, H, pal, dark) {
	const g = c.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.7);
	g.addColorStop(0, pal.mid);
	g.addColorStop(1, pal.bg);
	c.fillStyle = g;
	c.fillRect(0, 0, W, H);
	for (let k = 0; k < 70; k++) {
		disc(c, hash(71, k) * W, hash(72, k) * H, 0.3 + hash(73, k) * 0.8, pal.gold, (dark ? 0.5 : 0.28) * hash(74, k));
	}
}

function glass(c, x, y, p, dark) {
	const front = [
		[x, y - p],
		[x + p * 0.9, y + p * 0.62],
		[x - p * 0.9, y + p * 0.62]
	];
	const back = front.map(([a, b]) => [a + p * 0.34, b - p * 0.2]);
	const edge = dark ? 'rgba(235,245,255,.85)' : 'rgba(112,82,48,.8)';
	for (let k = 4; k > 0; k--) disc(c, x, y, p * (0.5 + k * 0.3), dark ? '#cfe3ff' : '#fff', 0.07);
	c.lineWidth = 0.8;
	poly(c, back, dark ? 'rgba(130,170,230,.16)' : 'rgba(160,185,210,.25)', edge);
	poly(c, [front[0], back[0], back[1], front[1]], dark ? 'rgba(190,215,255,.26)' : 'rgba(205,220,235,.6)', edge);
	const g = c.createLinearGradient(x - p, y + p * 0.6, x + p, y - p);
	g.addColorStop(0, dark ? 'rgba(120,165,255,.42)' : 'rgba(165,195,225,.65)');
	g.addColorStop(0.5, 'rgba(255,255,255,.72)');
	g.addColorStop(1, dark ? 'rgba(255,205,235,.35)' : 'rgba(245,215,205,.6)');
	c.lineWidth = 1.3;
	poly(c, front, g, edge);
	poly(
		c,
		[
			[x - p * 0.08, y - p * 0.68],
			[x + p * 0.06, y - p * 0.6],
			[x - p * 0.56, y + p * 0.46],
			[x - p * 0.66, y + p * 0.46]
		],
		'rgba(255,255,255,.5)'
	);
}

function ring(c, L, pal, signs) {
	const { cx, cy, R, s, at } = L;
	const oval = (k, dy, width, color) => {
		c.lineWidth = width;
		c.strokeStyle = color;
		c.beginPath();
		c.ellipse(cx, cy + dy, R * k, R * k * s, 0, 0, TAU);
		c.stroke();
	};
	oval(1, 5 * Math.sqrt(1 - s * s), 1, pal.soft);
	oval(1, 0, 1.5, pal.gold);
	oval(0.985, 0, 0.5, pal.gold);
	oval(0.87, 0, 0.9, pal.gold);
	c.strokeStyle = pal.gold;
	for (let d = 0; d < 360; d += 5) {
		const a = at(d, d % 30 ? (d % 10 ? 0.97 : 0.955) : 0.87);
		const b = at(d, 1);
		c.lineWidth = d % 30 ? 0.5 : 1.1;
		c.beginPath();
		c.moveTo(a.x, a.y);
		c.lineTo(b.x, b.y);
		c.stroke();
	}
	c.font = `600 ${clamp(R * 0.034, 9, 13)}px ${FONT}`;
	for (let i = 0; i < 12; i++) {
		const name = String(signs[i] ?? '');
		const a = at(i * 30 + 2, 0.925);
		const b = at(i * 30 + 28, 0.925);
		const m = at(i * 30 + 15, 0.925);
		const full = c.measureText(name).width < Math.hypot(b.x - a.x, b.y - a.y) * 0.88;
		let angle = full ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
		if (angle > Math.PI / 2) angle -= Math.PI;
		if (angle < -Math.PI / 2) angle += Math.PI;
		c.save();
		c.translate(m.x, m.y);
		c.rotate(angle);
		label(c, full ? name : Array.from(name).slice(0, 3).join(''), 0, 0, pal.ink, pal.bg);
		c.restore();
	}
}

function fans(c, L, O, pal, planets, active) {
	const N = 14;
	const reach = L.R * 0.7;
	const inks = Array.from({ length: N }, (_, k) => {
		const hue = (k / (N - 1)) * 280;
		const g = c.createRadialGradient(O.x, O.y, 0, O.x, O.y, reach);
		g.addColorStop(0, `hsla(${hue},95%,${pal.L}%,0)`);
		g.addColorStop(0.28, `hsla(${hue},95%,${pal.L}%,.8)`);
		g.addColorStop(1, `hsla(${hue},95%,${pal.L}%,.28)`);
		return g;
	});
	c.save();
	c.globalCompositeOperation = pal.blend;
	for (const b of L.badges) {
		const power = glow(planets[b.i].mag);
		const half = Math.min(L.gap * 0.42, 7 + power * 6);
		const end = (u) => L.at(b.shown + u * half, 0.7, L.flat);
		c.globalAlpha = clamp((0.32 + 0.5 * power) * (b.i === active ? 1.5 : 0.85), 0, 1);
		for (let k = 0; k < N; k++) {
			const p = end((2 * k) / N - 1);
			const q = end((2 * (k + 1)) / N - 1);
			poly(
				c,
				[
					[O.x, O.y],
					[p.x, p.y],
					[q.x, q.y]
				],
				inks[k]
			);
		}
	}
	c.globalCompositeOperation = 'source-over';
	for (const b of L.badges) {
		const power = glow(planets[b.i].mag);
		const half = Math.min(L.gap * 0.42, 7 + power * 6);
		const count = Math.round(14 + 18 * power);
		for (let k = 0; k < count; k++) {
			const u = hash(b.i, k) * 2 - 1;
			const t = 0.28 + 0.7 * hash(b.i + 20, k);
			const e = L.at(b.shown + u * half, 0.7, L.flat);
			const x = O.x + (e.x - O.x) * t;
			const y = O.y + (e.y - O.y) * t;
			// Twinkle follows the dial, so dragging sparkles and a still frame stays still.
			const shine = 0.55 + 0.45 * Math.sin(hash(b.i + 40, k) * TAU + L.turn * RAD * 5);
			const size = 0.4 + hash(b.i + 60, k) * 1.1;
			const color = `hsl(${(u + 1) * 140},90%,${pal.blend === 'lighter' ? 82 : 42}%)`;
			disc(c, x, y, size, color, shine);
			if (k % 6 === 0) {
				c.globalAlpha = shine * 0.8;
				c.fillRect(x - size * 3, y - 0.3, size * 6, 0.6);
				c.fillRect(x - 0.3, y - size * 3, 0.6, size * 6);
			}
		}
	}
	c.restore();
}

function badge(c, x, y, r, planet, pal, state) {
	const power = glow(planet.mag);
	for (let k = 4; k > 0; k--)
		disc(c, x, y, r + k * (1.5 + power * (state ? 3 : 1.8)), planet.color, 0.05 + power * 0.07);
	disc(c, x, y, r, pal.face);
	disc(c, x, y, r, planet.color, 0.16);
	c.lineWidth = 1;
	c.strokeStyle = pal.soft;
	c.beginPath();
	c.arc(x, y, r, 0, TAU);
	c.stroke();
	// The bright rim shows the illuminated fraction as a share of the full circle.
	c.lineWidth = state ? 3 : 2;
	c.strokeStyle = planet.color;
	c.beginPath();
	c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(num(planet.lit, 1), 0, 1));
	c.stroke();
	if (state === 2) {
		c.lineWidth = 1.2;
		c.strokeStyle = pal.gold;
		c.beginPath();
		c.arc(x, y, r + 4, 0, TAU);
		c.stroke();
	}
	c.font = `${Math.round(r * 1.25)}px ${GLYPH}`;
	c.fillStyle = pal.ink;
	c.fillText(`${planet.glyph}\uFE0E`, x, y + 0.5);
}

function expandedView(c, W, H, planet, lines, pal, dark) {
	const m = clamp(W * 0.05, 12, 40);
	const x1 = W - m;
	const top = Math.max(69, H * 0.3);
	const height = Math.max(20, H - Math.max(46, H * 0.17) - top);
	const bottom = top + height;
	const px = W * 0.74;
	const p = clamp(W * 0.03, 10, 20);
	const g = c.createLinearGradient(m, 0, x1, 0);
	for (let nm = 380; nm <= 750; nm += 5) g.addColorStop((nm - 380) / 370, nmColor(nm));
	c.globalAlpha = dark ? 0.24 : 0.3;
	poly(
		c,
		[
			[px, 26],
			[x1, top],
			[m, top]
		],
		g
	);
	c.globalAlpha = 1;
	glass(c, px, 26, p, dark);
	badge(c, m + 14, 26, 13, planet, pal, 1);
	c.textAlign = 'left';
	c.font = `600 ${W < 420 ? 14 : 18}px ${FONT}`;
	label(c, planet.name, m + 38, 26, pal.ink, pal.bg);
	for (let k = 5; k > 0; k--) {
		c.globalAlpha = 0.05 * glow(planet.mag) + 0.02;
		c.fillStyle = g;
		c.fillRect(m - k * 2, top - k * 2, x1 - m + k * 4, height + k * 4);
	}
	c.globalAlpha = 1;
	c.fillStyle = g;
	c.fillRect(m, top, x1 - m, height);
	c.globalAlpha = 0.08;
	c.fillStyle = planet.color;
	c.fillRect(m, top, x1 - m, height);
	c.globalAlpha = 1;
	const sheen = c.createLinearGradient(0, top, 0, bottom);
	sheen.addColorStop(0, 'rgba(255,255,255,.32)');
	sheen.addColorStop(0.35, 'rgba(255,255,255,0)');
	sheen.addColorStop(1, 'rgba(0,0,0,.28)');
	c.fillStyle = sheen;
	c.fillRect(m, top, x1 - m, height);
	for (let k = 0; k < 80; k++) {
		disc(
			c,
			m + hash(90, k) * (x1 - m),
			top + hash(91, k) * height,
			0.3 + hash(92, k) * 0.9,
			'#fff',
			0.15 + hash(93, k) * 0.45
		);
	}
	const visible = lines.filter((l) => l.nm >= 380 && l.nm <= 750).sort((a, b) => a.nm - b.nm);
	const rows = [-Infinity, -Infinity];
	c.textAlign = 'center';
	c.font = `600 10px ${FONT}`;
	for (const line of visible) {
		const x = spectrumX44(line.nm, m, x1);
		c.fillStyle = 'rgba(3,6,16,.3)';
		c.fillRect(x - 1.8, top, 3.6, height);
		c.fillStyle = 'rgba(3,6,16,.94)';
		c.fillRect(x - 0.7, top, 1.4, height);
		const text = String(line.label ?? '');
		const w = c.measureText(text).width / 2;
		const tx = clamp(x, w + 3, Math.max(w + 3, W - w - 3));
		const row = rows.findIndex((right) => tx - w > right + 4);
		if (!text || row < 0) continue; // the gap is always drawn; only a colliding label is dropped
		rows[row] = tx + w;
		label(c, text, tx, top - 9 - row * 12, pal.ink, pal.bg);
	}
	c.strokeStyle = pal.gold;
	c.lineWidth = 0.8;
	c.strokeRect(m, top, x1 - m, height);
	for (let nm = 380; nm <= 750; nm += 10) {
		const x = spectrumX44(nm, m, x1);
		c.beginPath();
		c.moveTo(x, bottom);
		c.lineTo(x, bottom + (nm % 50 ? 4 : 8));
		c.stroke();
	}
	c.font = `10px ${FONT}`;
	c.fillStyle = pal.ink;
	for (let nm = 400; nm < 750; nm += W < 420 ? 100 : 50) {
		const x = spectrumX44(nm, m, x1);
		if (x - m > 36 && x1 - x > 48) c.fillText(String(nm), x, bottom + 16);
	}
	c.textAlign = 'left';
	c.fillText('380', m, bottom + 16);
	c.textAlign = 'right';
	c.fillText('750 nm', x1, bottom + 16);
	c.textAlign = 'center';
	c.fillStyle = pal.gold;
	c.fillText(visible.length ? 'Illustrative hues · shared solar lines' : 'Illustrative hues', W / 2, bottom + 34);
}

export function prism44(canvas, options) {
	const {
		roll = 0,
		tilt = 55,
		dark = true,
		selected = 0,
		hover = -1,
		signs = [],
		expanded = false,
		lines = []
	} = options;
	const planets = options.planets.slice(0, 10);
	const W = canvas.clientWidth || 320;
	const H = canvas.clientHeight || 320;
	const dpr = clamp(num(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(W * dpr);
	const bh = Math.round(H * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	const c = canvas.getContext('2d');
	const pal = palette(dark);
	const chosen = clamp(Math.round(num(selected, 0)), 0, Math.max(0, planets.length - 1));
	c.save();
	c.setTransform(dpr, 0, 0, dpr, 0, 0);
	c.clearRect(0, 0, W, H);
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	backdrop(c, W, H, pal, dark);
	if (expanded && planets.length) {
		expandedView(c, W, H, planets[chosen], lines, pal, dark);
		c.restore();
		return () => -1; // the spectrum replaces the dial, so no planet badge is visible to hit
	}
	const L = layout44(W, H, { roll, tilt, planets });
	const active = planets[hover] ? hover : chosen;
	const p = L.R * 0.19;
	const O = { x: L.cx, y: L.cy - p * 0.2 };
	ring(c, L, pal, signs);
	c.globalAlpha = 0.18;
	c.fillStyle = '#000';
	c.beginPath();
	c.ellipse(L.cx, L.cy + p * 0.75, p, p * 0.3 * L.s, 0, 0, TAU);
	c.fill();
	c.globalAlpha = 1;
	fans(c, L, O, pal, planets, active);
	for (const b of L.badges) {
		c.globalAlpha = b.i === active ? 1 : 0.6;
		c.lineWidth = b.i === active ? 1.8 : 0.9;
		c.strokeStyle = planets[b.i].color;
		const bend = L.at(b.shown, 0.8, (L.s + L.flat) / 2);
		c.beginPath();
		c.moveTo(b.x, b.y);
		c.quadraticCurveTo(bend.x, bend.y, b.pin.x, b.pin.y);
		c.stroke();
		c.globalAlpha = 1;
		disc(c, b.pin.x, b.pin.y, b.i === active ? 3.4 : 2.3, planets[b.i].color);
	}
	glass(c, O.x, O.y, p, dark);
	for (const b of [...L.badges].sort((a, z) => a.y - z.y)) {
		badge(c, b.x, b.y, b.r, planets[b.i], pal, b.i === chosen ? 2 : b.i === hover ? 1 : 0);
	}
	if (planets.length) {
		const body = planets[active];
		const minutes = Math.floor(mod(num(body.lon, 0)) * 60 + 1e-6);
		const place = `${Math.floor((minutes % 1800) / 60)}°${String(minutes % 60).padStart(2, '0')}′`;
		let text = `${body.name}  ${place} ${signs[Math.floor(minutes / 1800) % 12] ?? ''}`;
		if (W >= 420 && Number.isFinite(body.mag)) text += `  ·  mag ${body.mag.toFixed(1)}`;
		if (W >= 420 && Number.isFinite(body.lit)) text += `  ·  ${Math.round(clamp(body.lit, 0, 1) * 100)}% lit`;
		c.font = `600 ${W < 420 ? 11 : 13}px ${FONT}`;
		label(c, text, W / 2, H - 12, pal.ink, pal.bg);
	}
	c.restore();
	const reach = Math.max(22, L.r + 4);
	return (x, y) => {
		let found = -1;
		let best = reach;
		for (const b of L.badges) {
			const d = Math.hypot(x - b.x, y - b.y);
			if (d <= best) {
				best = d;
				found = b.i;
			}
		}
		return found;
	};
}
