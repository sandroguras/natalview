// sectorsDial34.mjs
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const THEMES = {
	dark: {
		sector: 'rgba(24,38,78,0.82)',
		red: 'rgba(214,58,66,0.5)',
		rim: '#0b1228',
		line: 'rgba(150,175,230,0.6)',
		fine: 'rgba(150,175,230,0.2)',
		text: '#dfe7ff',
		halo: 'rgba(8,13,30,0.85)',
		glow: '#6fb6ff',
		disc: 'rgba(70,130,220,0.12)',
		badge: '#0e1630',
		gold: '#ffd36a'
	},
	light: {
		sector: 'rgba(250,243,226,0.88)',
		red: 'rgba(205,60,50,0.38)',
		rim: '#cdb48a',
		line: 'rgba(139,101,52,0.65)',
		fine: 'rgba(139,101,52,0.24)',
		text: '#4f3a1d',
		halo: 'rgba(255,250,240,0.88)',
		glow: '#b98235',
		disc: 'rgba(190,140,70,0.12)',
		badge: '#fffaf0',
		gold: '#a87400'
	}
};

// Moves angles as little as possible so that neighbours sit at least `gap` apart around the circle.
function disperse(angles, gap) {
	const order = angles.map((angle, i) => ({ angle, i })).sort((a, b) => a.angle - b.angle || a.i - b.i);
	const n = order.length;
	let cut = 0;
	let widest = -1;
	order.forEach((item, k) => {
		const space = k ? item.angle - order[k - 1].angle : item.angle + TAU - order[n - 1].angle;
		if (space > widest) [widest, cut] = [space, k];
	});
	// Unroll the circle at its widest empty stretch, then merge crowded neighbours into centred blocks.
	const line = order.map((_, k) => {
		const item = order[(cut + k) % n];
		return { i: item.i, angle: item.angle + (cut + k >= n ? TAU : 0) };
	});
	const blocks = [];
	line.forEach((item, k) => {
		let block = { sum: item.angle - k * gap, count: 1 };
		while (blocks.length && blocks.at(-1).sum / blocks.at(-1).count >= block.sum / block.count) {
			const last = blocks.pop();
			block = { sum: last.sum + block.sum, count: last.count + block.count };
		}
		blocks.push(block);
	});
	const out = [];
	let k = 0;
	for (const { sum, count } of blocks) {
		for (let j = 0; j < count; j++, k++) out[line[k].i] = sum / count + k * gap;
	}
	return out;
}

// Angles are in degrees. Roll turns the scene about the vertical axis; tilt is the camera's elevation.
// The canvas needs a CSS size. Pass `labels` to localize the three captions.
export function sectorsDial34(canvas, options) {
	const { roll = 0, tilt = 30, dark = false, selected = -1, hover = -1, planets = [], labels = {} } = options;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	if (!w || !h) return () => -1;
	const dpr = globalThis.devicePixelRatio || 1;
	const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
	if (canvas.width !== pw) canvas.width = pw;
	if (canvas.height !== ph) canvas.height = ph;
	const ctx = canvas.getContext('2d');
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.globalAlpha = 1;
	ctx.clearRect(0, 0, w, h);
	ctx.lineJoin = ctx.lineCap = 'round';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';

	const c = dark ? THEMES.dark : THEMES.light;
	const size = Math.min(w, h, 900);
	const [cx, cy] = [w / 2, h / 2];
	const R = size * 0.29;
	const inner = R * 0.52;
	const badgeR = Math.max(12, size * 0.045);
	const orbit = size / 2 - badgeR - 2;
	const font = clamp(size * 0.03, 9, 18);
	const r = (roll * Math.PI) / 180;
	const e = (clamp(tilt, 15, 80) * Math.PI) / 180;
	const face = (Math.cos(r) >= 0 ? 1 : -1) * R * 0.035;

	// World axes: x right, y up, z towards the viewer at roll 0.
	const project = (x, y, z) => {
		const near = z * Math.cos(r) - x * Math.sin(r);
		return [cx + x * Math.cos(r) + z * Math.sin(r), cy - y * Math.cos(e) + near * Math.sin(e)];
	};
	// Phase 0 is rise (left), 3 highest, 6 set, 9 lowest.
	const onDial = (phase, radius, z = face) => {
		const a = Math.PI - (phase * Math.PI) / 6;
		return project(Math.cos(a) * radius, Math.sin(a) * radius, z);
	};
	const onCompass = (a, radius) => project(Math.cos(a) * radius, 0, Math.sin(a) * radius);
	const arc = (i, radius, z) => Array.from({ length: 13 }, (_, k) => onDial(i + k / 12, radius, z));
	const trace = (points, close) => {
		ctx.beginPath();
		points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
		if (close) ctx.closePath();
	};
	const fill = (points, color) => {
		trace(points, true);
		ctx.fillStyle = color;
		ctx.fill();
	};
	const stroke = (points, color, width, close = false) => {
		trace(points, close);
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
	};
	const glow = (points, color, width, close) => {
		for (const [scale, alpha] of [
			[7, 0.1],
			[3.5, 0.22],
			[1, 1]
		]) {
			ctx.globalAlpha = alpha;
			stroke(points, color, width * scale, close);
		}
		ctx.globalAlpha = 1;
	};
	const text = (value, [x, y], px, color, maxWidth = size, halo = true) => {
		ctx.font = `600 ${px}px system-ui, sans-serif`;
		if (halo) {
			ctx.strokeStyle = c.halo;
			ctx.lineWidth = 3;
			ctx.strokeText(value, x, y, maxWidth);
		}
		ctx.fillStyle = color;
		ctx.fillText(value, x, y, maxWidth);
	};
	const half = (from, alpha) => {
		const sectors = [0, 1, 2, 3, 4, 5].map((i) => i + from);
		ctx.globalAlpha = alpha;
		for (const i of sectors)
			for (const radius of [R, inner]) {
				fill([...arc(i, radius, -face), ...arc(i, radius, face).reverse()], c.rim);
			}
		for (const i of sectors) {
			const shape = [...arc(i, R), ...arc(i, inner).reverse()];
			fill(shape, i === 0 || i === 3 ? c.red : c.sector);
			for (let k = 1; k < 6; k++) stroke([onDial(i + k / 6, inner), onDial(i + k / 6, R)], c.fine, 0.7);
			stroke([onDial(i, 0), onDial(i, inner)], c.fine, 0.7);
			stroke(shape, c.line, 1, true);
		}
		ctx.globalAlpha = alpha * clamp(Math.abs(Math.cos(r)) * 3, 0, 1); // Numbers fade when the dial is edge-on.
		for (const i of sectors) text(String(i + 1), onDial(i + 0.5, R * 0.76), font, c.text);
		ctx.globalAlpha = 1;
	};

	// The lower half shows through the horizon and the upper half stands in front of its far edge.
	const compass = Array.from({ length: 96 }, (_, k) => onCompass((k / 96) * TAU, R * 1.28));
	half(6, 0.78);
	fill(compass, c.disc);
	glow(compass, c.glow, 1.5, true);
	for (let k = 0; k < 36; k++) {
		const a = (k / 36) * TAU;
		stroke([onCompass(a, R * (k % 9 ? 1.23 : 1.14)), onCompass(a, R * 1.28)], c.glow, k % 9 ? 0.7 : 1.6);
	}
	half(0, 1);

	const badges = planets.flatMap((planet, index) =>
		Number.isFinite(planet?.phase) ? [{ ...planet, index, dot: onDial(planet.phase, R) }] : []
	);
	const wanted = badges.map(({ dot }) => Math.atan2(dot[1] - cy, dot[0] - cx));
	disperse(wanted, 2 * Math.asin((badgeR + 1) / orbit)).forEach((a, i) => {
		Object.assign(badges[i], { a, x: cx + Math.cos(a) * orbit, y: cy + Math.sin(a) * orbit });
	});
	const chosen = badges.find((b) => b.index === selected);
	if (chosen) glow([onDial(chosen.phase, 0), chosen.dot], c.gold, 2);
	const disc = (x, y, radius, color) => {
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, TAU);
		ctx.fillStyle = color;
		ctx.fill();
	};
	for (const b of badges) {
		const active = b.index === selected || b.index === hover;
		ctx.globalAlpha = active ? 1 : 0.65;
		stroke([b.dot, [b.x, b.y]], b === chosen ? c.gold : b.color, active ? 1.8 : 1);
		ctx.globalAlpha = 1;
		disc(...b.dot, Math.max(2.5, size * 0.007), b === chosen ? c.gold : b.color);
	}
	const caption = (value, [x, y], dy, maxWidth) => text(value, [x, y + dy], font, c.text, maxWidth);
	caption(labels.rise ?? 'rise', project(-R * 1.17, 0, 0), font, size * 0.1);
	caption(labels.set ?? 'set', project(R * 1.17, 0, 0), font, size * 0.1);
	caption(labels.highest ?? 'highest', project(0, R * 1.14, 0), -font * 0.5, size * 0.3);
	for (const b of badges) {
		disc(b.x, b.y, badgeR, c.badge);
		ctx.strokeStyle = b === chosen ? c.gold : b.color;
		ctx.lineWidth = b === chosen ? 3 : b.index === hover ? 2.5 : 1.2;
		ctx.stroke();
		text(`${b.glyph}\uFE0E`, [b.x, b.y], badgeR * 1.2, b.color, badgeR * 1.7, false);
	}
	return function hit(x, y) {
		let best = -1;
		let reach = Math.max(22, badgeR + 4); // At least a 44px touch target; the nearest badge wins.
		for (const b of badges) {
			const distance = Math.hypot(x - b.x, y - b.y);
			if (distance <= reach) [best, reach] = [b.index, distance];
		}
		return best;
	};
}
