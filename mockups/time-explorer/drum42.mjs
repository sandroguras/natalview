// drum42.mjs
// Sign drum: a 12-sided horizontal prism. Each face is one sign, longitude rises upwards.
// roll 0 puts the selected planet (or the first one, the Sun) at the front. The glowing band
// is the sign now at the front. tilt turns the long axis away from the viewer and opens the end cap.
const RAD = Math.PI / 180;
const APOTHEM = Math.cos(15 * RAD);
const ZODIAC = [...'♈♉♊♋♌♍♎♏♐♑♒♓'];
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const SYMBOLS = '"Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", sans-serif';
const DARK = {
	inner: '#16294f',
	outer: '#050b1d',
	gold: '236,196,112',
	glass: '126,164,255',
	band: '255,206,112',
	text: '#fff4d6',
	halo: '#071024',
	shadow: '0,0,0'
};
const LIGHT = {
	inner: '#fffdf7',
	outer: '#efe2c8',
	gold: '128,82,26',
	glass: '190,142,76',
	band: '224,150,44',
	text: '#3a2410',
	halo: '#fffaf0',
	shadow: '92,58,20'
};

const mod = (v, n) => ((v % n) + n) % n;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const finite = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const rgba = (rgb, alpha) => `rgba(${rgb},${clamp(alpha, 0, 1)})`;
const textGlyph = (glyph) => `${String(glyph).replace(/[\uFE0E\uFE0F]/g, '')}\uFE0E`;

function luminance(rgb) {
	const [r, g, b] = rgb.map((v) => {
		const c = v / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Moves a hex color towards white or black until it reads on the badge (4.5:1).
export function readable(color, dark) {
	const match = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color ?? '');
	if (!match) return color || (dark ? '#ffffff' : '#000000');
	const hex = match[1].length === 3 ? [...match[1]].map((c) => c + c).join('') : match[1];
	const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
	const ground = luminance(dark ? [7, 16, 36] : [255, 250, 240]);
	let mixed = rgb;
	for (let step = 0; step <= 20; step++) {
		mixed = rgb.map((v) => Math.round(v + ((dark ? 255 : 0) - v) * (step / 20)));
		const l = luminance(mixed);
		if ((Math.max(l, ground) + 0.05) / (Math.min(l, ground) + 0.05) >= 4.5) break;
	}
	return `rgb(${mixed.join(',')})`;
}

export function drumGeometry(width, height, options = {}) {
	const { roll = 0, tilt = 35, selected = -1, planets = [], signs = [] } = options;
	const yaw = clamp(finite(tilt, 35), 15, 80) * 0.5 * RAD;
	const sin = Math.sin(yaw);
	const cos = Math.cos(yaw);
	const base = planets[selected] ?? planets[0];
	const front = mod(finite(base?.lon, 0) + finite(roll, 0), 360);
	const availW = Math.max(1, width - 2 * clamp(width * 0.035, 8, 28));
	const availH = Math.max(1, height - 2 * clamp(height * 0.1, 14, 44));
	const half = clamp((availW / availH - sin) / cos, 1.5, 4.2);
	const distance = 8 + 6 * half; // far enough that the right end cap always faces the viewer

	const raw = (x, radius, angle) => {
		const z = radius * Math.cos(angle);
		const depth = x * sin + z * cos;
		const s = distance / (distance - depth);
		return { x: (x * cos - z * sin) * s, y: -radius * Math.sin(angle) * s, depth };
	};
	// Fit the whole swept circle, so the drum keeps its size and place while it rolls.
	let left = Infinity,
		right = -Infinity,
		top = Infinity,
		bottom = -Infinity;
	for (const x of [-half, half]) {
		for (let a = 0; a < 360; a += 5) {
			const p = raw(x, 1, a * RAD);
			left = Math.min(left, p.x);
			right = Math.max(right, p.x);
			top = Math.min(top, p.y);
			bottom = Math.max(bottom, p.y);
		}
	}
	const scale = Math.min(availW / (right - left), availH / (bottom - top));
	const ox = width / 2 - ((left + right) / 2) * scale;
	const oy = height / 2 - ((top + bottom) / 2) * scale;

	const project = (x, lon) => {
		const radius = APOTHEM / Math.cos((mod(lon, 30) - 15) * RAD); // flat face, exact angle
		const p = raw(x, radius, (lon - front) * RAD);
		return { x: ox + p.x * scale, y: oy + p.y * scale, depth: p.depth };
	};
	const middle = (lon) => Math.floor(mod(lon, 360) / 30) * 30 + 15;
	const facing = (lon) => Math.cos((middle(lon) - front) * RAD) * cos * distance > APOTHEM;

	// Phones get three-letter sign names, so that ten planet lanes still fit.
	const font = clamp(width * 0.022, 10, 15);
	const names = signs.map((name) => (width < 420 ? String(name).slice(0, 3) : String(name)));
	const longest = Math.max(3, ...names.map((name) => name.length));
	const unit = scale * cos;
	const laneStart = -half + (font * 2.3) / unit;
	const laneEnd = half - (longest * font * 0.6 + 10) / unit;
	const size = clamp(width * 0.032, 12, 21);
	const inset = size * 0.8 + 2;
	const keepInside = (m) => {
		m.x = clamp(m.x, inset, Math.max(inset, width - inset));
		m.y = clamp(m.y, inset, Math.max(inset, height - inset));
	};
	const markers = planets.map((planet, index) => {
		const lon = finite(planet.lon, 0);
		const lane = laneStart + ((index + 0.5) / planets.length) * (laneEnd - laneStart);
		const dot = project(lane, lon);
		const y = dot.y + size * (index % 2 ? 1.2 : -1.2); // alternate sides to ease conjunctions
		const marker = { index, lon, lane, dot, front: facing(lon), x: dot.x, y };
		keepInside(marker);
		return marker;
	});
	// Dots stay exact. Only the glyph badges move apart, so each one can be selected.
	const gap = size * 1.35;
	for (let pass = 0; pass < 80; pass++) {
		let moved = false;
		for (let i = 0; i < markers.length; i++) {
			for (let j = i + 1; j < markers.length; j++) {
				const a = markers[i],
					b = markers[j];
				let dx = b.x - a.x,
					dy = b.y - a.y,
					d = Math.hypot(dx, dy);
				if (d >= gap - 0.05) continue;
				if (d < 0.01) {
					dx = Math.cos(i * 2.4 + j);
					dy = Math.sin(i * 2.4 + j);
					d = 1;
				}
				const push = (gap - Math.hypot(b.x - a.x, b.y - a.y)) / 2 / d;
				a.x -= dx * push;
				a.y -= dy * push;
				b.x += dx * push;
				b.y += dy * push;
				keepInside(a);
				keepInside(b);
				moved = true;
			}
		}
		if (!moved) break;
	}
	const hit = (x, y) => {
		let best = -1,
			nearest = 22; // a 44px touch target; the closest planet wins
		for (const m of markers) {
			const d = Math.min(Math.hypot(x - m.x, y - m.y), Math.hypot(x - m.dot.x, y - m.dot.y) + 4);
			if (d < nearest) {
				nearest = d;
				best = m.index;
			}
		}
		return best;
	};
	return { front, half, scale, font, size, names, markers, project, facing, hit };
}

export function drum42(canvas, options = {}) {
	const { dark = true, selected = -1, hover = -1, planets = [], signs = [] } = options;
	const rect = canvas.getBoundingClientRect?.();
	const width = canvas.clientWidth || rect?.width || 0;
	const height = canvas.clientHeight || rect?.height || 0;
	if (width < 1 || height < 1) return () => -1;
	const geo = drumGeometry(width, height, options);
	const { front, half, scale, font, size, project, facing } = geo;
	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const pixelW = Math.round(width * dpr),
		pixelH = Math.round(height * dpr);
	if (canvas.width !== pixelW) canvas.width = pixelW;
	if (canvas.height !== pixelH) canvas.height = pixelH;
	const ctx = canvas.getContext('2d');
	if (!ctx) return geo.hit;
	const c = dark ? DARK : LIGHT;
	ctx.setTransform(pixelW / width, 0, 0, pixelH / height, 0, 0);
	ctx.globalAlpha = 1;
	ctx.shadowBlur = 0;
	ctx.clearRect(0, 0, width, height);
	ctx.lineJoin = ctx.lineCap = 'round';
	ctx.textBaseline = 'middle';

	const glow = (color, blur) => {
		ctx.shadowColor = color;
		ctx.shadowBlur = blur * dpr;
	};
	const trace = (points, close = true) => {
		ctx.beginPath();
		points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
		if (close) ctx.closePath();
	};
	const stroke = (color, line) => {
		ctx.strokeStyle = color;
		ctx.lineWidth = line;
		ctx.stroke();
	};
	const circle = (x, y, r) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
	};
	const face = (k) => [
		project(-half, k * 30),
		project(half, k * 30),
		project(half, k * 30 + 30),
		project(-half, k * 30 + 30)
	];
	const sheen = (points, rgb, edge, centre) => {
		const g = ctx.createLinearGradient(points[0].x, 0, points[1].x, 0);
		g.addColorStop(0, rgba(rgb, edge));
		g.addColorStop(0.45, rgba(rgb, centre));
		g.addColorStop(1, rgba(rgb, edge));
		return g;
	};

	// Backdrop and the soft shadow under the floating drum.
	const reach = Math.max(width, height) * 0.7;
	const backdrop = ctx.createRadialGradient(width / 2, height * 0.45, 0, width / 2, height * 0.45, reach);
	backdrop.addColorStop(0, c.inner);
	backdrop.addColorStop(1, c.outer);
	ctx.fillStyle = backdrop;
	ctx.fillRect(0, 0, width, height);
	ctx.save();
	ctx.translate(width / 2, Math.min(height - 8, height / 2 + scale * 1.13));
	ctx.scale(1, 0.07);
	const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.44);
	shade.addColorStop(0, rgba(c.shadow, dark ? 0.6 : 0.3));
	shade.addColorStop(1, rgba(c.shadow, 0));
	ctx.fillStyle = shade;
	circle(0, 0, width * 0.44);
	ctx.fill();
	ctx.restore();

	// Glass faces: the far side first, then the near side.
	const order = Array.from({ length: 12 }, (_, k) => k);
	const near = order.filter((k) => facing(k * 30 + 15));
	for (const k of order.filter((n) => !near.includes(n))) {
		const points = face(k);
		trace(points);
		ctx.fillStyle = sheen(points, c.glass, 0.1, 0.03);
		ctx.fill();
		stroke(rgba(c.gold, 0.28), 0.8);
	}
	for (const k of near) {
		const light = Math.max(0, Math.cos((k * 30 + 15 - front) * RAD));
		const points = face(k);
		trace(points);
		ctx.fillStyle = sheen(points, c.glass, 0.12 + 0.1 * light, 0.06 + 0.13 * light);
		ctx.fill();
		stroke(rgba(c.gold, 0.45 + 0.4 * light), 1.1);
	}

	// The glowing band of the sign at the front.
	const active = Math.floor(front / 30) % 12;
	const band = face(active);
	ctx.save();
	glow(rgba(c.band, 0.9), 22);
	trace(band);
	ctx.fillStyle = sheen(band, c.band, dark ? 0.34 : 0.42, dark ? 0.17 : 0.24);
	ctx.fill();
	stroke(rgba(dark ? c.band : c.gold, 0.95), 1.8);
	ctx.restore();

	// Gold subdivisions: every degree at both ends, every five degrees across.
	const across = new Path(ctx),
		ends = new Path(ctx);
	for (let lon = 0; lon < 360; lon++) {
		if (lon % 30 === 0 || !facing(lon)) continue;
		if (lon % 5 === 0) across.add(project(-half, lon), project(half, lon));
		const length = half * (lon % 10 === 0 ? 0.065 : lon % 5 === 0 ? 0.048 : 0.028);
		ends.add(project(-half, lon), project(-half + length, lon));
		ends.add(project(half, lon), project(half - length, lon));
	}
	across.stroke(rgba(c.gold, dark ? 0.16 : 0.2), 0.6);
	ends.stroke(rgba(c.gold, 0.72), 0.7);

	// The right end cap with its hub.
	const rim = order.map((k) => project(half, k * 30));
	trace(rim);
	ctx.fillStyle = rgba(c.glass, dark ? 0.16 : 0.2);
	ctx.fill();
	stroke(rgba(c.gold, 0.9), 1.4);
	const hub = {
		x: rim.reduce((sum, p) => sum + p.x, 0) / 12,
		y: rim.reduce((sum, p) => sum + p.y, 0) / 12
	};
	const spokes = new Path(ctx);
	rim.forEach((p) => spokes.add(hub, p));
	spokes.stroke(rgba(c.gold, 0.26), 0.7);
	circle(hub.x, hub.y, 2.4);
	ctx.fillStyle = rgba(c.gold, 0.9);
	ctx.fill();

	// The reading line at the exact front longitude.
	trace([project(-half, front), project(half, front)], false);
	ctx.setLineDash([2, 5]);
	stroke(rgba(c.gold, 0.8), 1);
	ctx.setLineDash([]);

	const drawMarker = (m) => {
		const planet = planets[m.index];
		const color = readable(planet.color, dark);
		const hot = m.index === hover,
			chosen = m.index === selected;
		const strong = hot || chosen;
		const r = size * (hot ? 0.78 : chosen ? 0.72 : 0.62);
		ctx.save();
		ctx.globalAlpha = m.front || strong ? 1 : 0.62;
		trace([m.dot, m], false);
		stroke(color, strong ? 1.6 : 0.9);
		glow(color, strong ? 18 : 10);
		circle(m.dot.x, m.dot.y, strong ? 4.2 : 3);
		ctx.fillStyle = m.front ? color : c.halo; // hollow dots are on the far side
		ctx.fill();
		stroke(color, 1.3);
		if (!strong) ctx.shadowBlur = 0;
		circle(m.x, m.y, r);
		ctx.fillStyle = c.halo;
		ctx.fill();
		stroke(color, strong ? 2 : 1);
		ctx.shadowBlur = 0;
		if (chosen) {
			circle(m.x, m.y, r + 3);
			stroke(rgba(c.gold, 0.95), 1.2);
		}
		ctx.font = `${size * (hot ? 1.1 : 0.98)}px ${SYMBOLS}`;
		ctx.textAlign = 'center';
		ctx.fillStyle = color;
		ctx.fillText(textGlyph(planet.glyph), m.x, m.y + size * 0.04);
		ctx.restore();
	};
	const plain = geo.markers.filter((m) => m.index !== hover && m.index !== selected);
	plain
		.filter((m) => !m.front)
		.sort((a, b) => a.dot.depth - b.dot.depth)
		.forEach(drawMarker);

	// Labels lie on the faces, so they turn and foreshorten with the drum.
	const faceText = (text, x, k, fontStyle, align) => {
		const lon = k * 30 + 15;
		const alpha = clamp((Math.cos((lon - front) * RAD) - 0.12) * 2.4, 0, 1);
		if (!alpha || !text) return;
		const p = project(x, lon),
			a = project(x - 0.01, lon),
			b = project(x + 0.01, lon);
		const low = project(x, lon - 4),
			high = project(x, lon + 4);
		const h = 0.02 * scale,
			v = 2 * APOTHEM * Math.tan(4 * RAD) * scale;
		ctx.save();
		ctx.globalAlpha = alpha;
		ctx.transform((b.x - a.x) / h, (b.y - a.y) / h, (low.x - high.x) / v, (low.y - high.y) / v, p.x, p.y);
		ctx.font = fontStyle;
		ctx.textAlign = align;
		ctx.strokeStyle = c.halo;
		ctx.lineWidth = 3;
		ctx.strokeText(text, 0, 0);
		if (k === active) glow(rgba(c.band, 0.9), dark ? 10 : 4);
		ctx.fillStyle = c.text;
		ctx.fillText(text, 0, 0);
		ctx.restore();
	};
	const edge = half * 0.075;
	for (const k of near) {
		const weight = k === active ? 700 : 500;
		faceText(textGlyph(ZODIAC[k]), -half + edge, k, `${font * 1.45}px ${SYMBOLS}`, 'left');
		faceText(geo.names[k], half - edge, k, `${weight} ${font}px ${SANS}`, 'right');
	}

	plain
		.filter((m) => m.front)
		.sort((a, b) => a.dot.depth - b.dot.depth)
		.forEach(drawMarker);
	if (selected !== hover && geo.markers[selected]) drawMarker(geo.markers[selected]);
	const hovered = geo.markers[hover];
	if (hovered) {
		drawMarker(hovered);
		const lon = mod(hovered.lon, 360);
		const text = `${planets[hover].name} ${Math.floor(lon % 30)}° ${signs[Math.floor(lon / 30)] ?? ''}`.trim();
		ctx.font = `600 ${Math.max(11, font)}px ${SANS}`;
		ctx.textAlign = 'center';
		const w = Math.min(width - 8, ctx.measureText(text).width + 16),
			h = font + 13;
		const x = clamp(hovered.x, w / 2 + 4, width - w / 2 - 4);
		const above = hovered.y - size - h / 2 - 4;
		const y = above > h / 2 + 2 ? above : hovered.y + size + h / 2 + 4;
		ctx.beginPath();
		if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, 6);
		else ctx.rect(x - w / 2, y - h / 2, w, h);
		ctx.fillStyle = c.halo;
		ctx.fill();
		stroke(rgba(c.gold, 0.95), 1);
		ctx.fillStyle = c.text;
		ctx.fillText(text, x, y, w - 8);
	}
	return geo.hit;
}

// Collects separate segments and draws them with a single stroke.
class Path {
	constructor(ctx) {
		this.ctx = ctx;
		this.segments = [];
	}
	add(a, b) {
		this.segments.push([a, b]);
	}
	stroke(color, line) {
		this.ctx.beginPath();
		for (const [a, b] of this.segments) {
			this.ctx.moveTo(a.x, a.y);
			this.ctx.lineTo(b.x, b.y);
		}
		this.ctx.strokeStyle = color;
		this.ctx.lineWidth = line;
		this.ctx.stroke();
	}
}
