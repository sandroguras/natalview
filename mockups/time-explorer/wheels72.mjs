// wheels72.mjs: NatalView V72, nested zodiac ribbons on a Canvas2D orthographic camera.
const RAD = Math.PI / 180;
const HALF = 0.07; // half the width of a ribbon, in scene units
const SIGNS = '♈♉♊♋♌♍♎♏♐♑♒♓';
const SYMBOLS = '"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols",serif';
const SANS = 'system-ui,-apple-system,"Segoe UI",sans-serif';

const DARK = {
	sky: ['#16204a', '#0a1130', '#040716'],
	star: '#dfe7ff',
	rim: '#ffe9ab',
	glow: '#e8ae45',
	tick: '#f0cc7c',
	mesh: '#d9aa52',
	sheen: '#ffe2a0',
	sector: ['#c9683f', '#a98a45', '#6f8fd0', '#3f78a8'],
	fill: 0.13,
	ink: '#ffe6a6',
	eye: '#0a1233',
	flare: ['rgba(255,252,235,1)', 'rgba(255,214,122,.55)', 'rgba(255,180,70,0)'],
	label: '#0b1335',
	text: '#fff6dc'
};
const LIGHT = {
	sky: ['#fffaf0', '#f6ead2', '#e6d3b0'],
	star: '#a37a3c',
	rim: '#80500f',
	glow: '#cf9a45',
	tick: '#8a5c1f',
	mesh: '#a87632',
	sheen: '#fff3cf',
	sector: ['#c9713f', '#a88538', '#7f8fae', '#5d8b9b'],
	fill: 0.2,
	ink: '#6d420c',
	eye: '#fffaf0',
	flare: ['rgba(255,255,248,1)', 'rgba(232,170,70,.6)', 'rgba(205,140,45,0)'],
	label: '#fffaf0',
	text: '#43290a'
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Force text presentation, so phones do not swap in emoji.
const plain = (glyph) => String(glyph ?? '').replace(/[\uFE0E\uFE0F]/g, '') + '\uFE0E';
const miss = () => -1;

export function wheels72(canvas, options = {}) {
	const { dark = true, rings = [], marks = [], selected = -1, hover = -1 } = options;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const ctx = w > 0 && h > 0 ? canvas.getContext('2d') : null;
	if (!ctx) return miss;

	const dpr = clamp(num(globalThis.devicePixelRatio, 1), 1, 2.5);
	const backingW = Math.max(1, Math.round(w * dpr));
	const backingH = Math.max(1, Math.round(h * dpr));
	if (canvas.width !== backingW) canvas.width = backingW;
	if (canvas.height !== backingH) canvas.height = backingH;

	const theme = dark ? DARK : LIGHT;
	const zoom = options.zoom > 0 ? num(options.zoom, 1) : 1;
	const roll = num(options.roll, 0) * RAD;
	const tilt = num(options.tilt, 0) * RAD;
	const size = Math.min(w, h);
	const small = size < 520;
	const cx = w / 2;
	const cy = h / 2;
	const scale = size * 0.42 * zoom;
	const unit = clamp(size / 620, 0.7, 1.2) * clamp(Math.sqrt(zoom), 0.8, 1.7);

	// The camera looks along -toward. Larger depth means closer to the viewer.
	const right = [-Math.sin(roll), Math.cos(roll), 0];
	const up = [-Math.sin(tilt) * Math.cos(roll), -Math.sin(tilt) * Math.sin(roll), Math.cos(tilt)];
	const toward = [Math.cos(tilt) * Math.cos(roll), Math.cos(tilt) * Math.sin(roll), Math.sin(tilt)];

	const planes = rings.map((ring) => {
		if (!ring || ring.hidden) return null;
		const { u, v, radius } = ring;
		const plane = {
			radius,
			ux: dot(u, right),
			uy: -dot(u, up),
			uz: dot(u, toward),
			vx: dot(v, right),
			vy: -dot(v, up),
			vz: dot(v, toward)
		};
		plane.facing = plane.uy * plane.vx - plane.ux * plane.vy;
		return Object.values(plane).every(Number.isFinite) ? plane : null;
	});

	function locate(plane, degrees, radius) {
		const c = Math.cos(degrees * RAD);
		const s = Math.sin(degrees * RAD);
		return {
			x: cx + scale * radius * (c * plane.ux + s * plane.vx),
			y: cy + scale * radius * (c * plane.uy + s * plane.vy),
			z: radius * (c * plane.uz + s * plane.vz),
			rx: c * plane.ux + s * plane.vx,
			ry: c * plane.uy + s * plane.vy,
			tx: c * plane.vx - s * plane.ux,
			ty: c * plane.vy - s * plane.uy
		};
	}
	function move(plane, degrees, radius) {
		const p = locate(plane, degrees, radius);
		ctx.moveTo(p.x, p.y);
	}
	function line(plane, degrees, radius) {
		const p = locate(plane, degrees, radius);
		ctx.lineTo(p.x, p.y);
	}
	function alpha(value) {
		ctx.globalAlpha = clamp(value, 0, 1);
	}
	function disc(x, y, r) {
		ctx.beginPath();
		ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
	}
	function stroke(color, width, opacity) {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		alpha(opacity);
		ctx.stroke();
	}

	function paintSky() {
		const sky = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * 0.58);
		theme.sky.forEach((color, i) => sky.addColorStop(i / 2, color));
		alpha(1);
		ctx.fillStyle = sky;
		ctx.fillRect(0, 0, w, h);
		let seed = 7201;
		const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
		const count = Math.round(clamp((w * h) / 2600, 45, 260));
		ctx.fillStyle = theme.star;
		for (let i = 0; i < count; i++) {
			const x = random() * w;
			const y = random() * h;
			const bright = random() ** 3;
			const r = 0.35 + bright * 0.95;
			alpha((dark ? 0.2 : 0.12) + bright * (dark ? 0.65 : 0.3));
			ctx.fillRect(x - r / 2, y - r / 2, r, r);
			if (bright > 0.72) {
				ctx.fillRect(x - r * 2.5, y - 0.2, r * 5, 0.4);
				ctx.fillRect(x - 0.2, y - r * 2.5, 0.4, r * 5);
			}
		}
	}

	function paintFlare() {
		const r = scale * 0.27;
		ctx.save();
		if (dark) ctx.globalCompositeOperation = 'lighter';
		const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
		glow.addColorStop(0, theme.flare[0]);
		glow.addColorStop(0.2, theme.flare[1]);
		glow.addColorStop(1, theme.flare[2]);
		ctx.fillStyle = glow;
		alpha(0.9);
		disc(cx, cy, r);
		ctx.fill();
		alpha(0.75);
		ctx.beginPath();
		for (let i = 0; i < 16; i++) {
			const a = (i * Math.PI) / 8;
			const reach = r * (i % 4 === 0 ? 1 : i % 2 === 0 ? 0.68 : 0.42);
			const waist = r * 0.035;
			ctx.moveTo(cx - Math.sin(a) * waist, cy + Math.cos(a) * waist);
			ctx.lineTo(cx + Math.cos(a) * reach, cy + Math.sin(a) * reach);
			ctx.lineTo(cx + Math.sin(a) * waist, cy - Math.cos(a) * waist);
			ctx.closePath();
		}
		ctx.fill();
		ctx.restore();
		ctx.fillStyle = '#fffdf2';
		alpha(1);
		disc(cx, cy, r * 0.13);
		ctx.fill();
		stroke(theme.rim, 0.8, 0.8);
	}

	const step = small ? 7.5 : 5;
	const tickStep = small ? 2.5 : 1;

	function paintSegment({ plane, start, z }) {
		const near = clamp((z + 1) / 2, 0, 1);
		const inner = plane.radius - HALF;
		const outer = plane.radius + HALF;
		const middle = start + step / 2;
		const end = start + step;
		ctx.beginPath();
		move(plane, start, outer);
		line(plane, middle, outer);
		line(plane, end, outer);
		line(plane, end, inner);
		line(plane, middle, inner);
		line(plane, start, inner);
		ctx.closePath();
		const sector = Math.floor(start / 30);
		ctx.fillStyle = theme.sector[sector % 4];
		alpha(theme.fill * (0.65 + near * 0.8) * (sector % 2 ? 0.8 : 1.2));
		ctx.fill();
		// Two soft highlights slide around the metal as the camera turns.
		const shine = Math.cos(middle * RAD - roll - plane.radius * 3) ** 8;
		ctx.fillStyle = theme.sheen;
		alpha(0.03 + shine * (0.1 + near * 0.16));
		ctx.fill();

		const low = plane.radius - HALF * 0.5;
		const high = plane.radius + HALF * 0.5;
		ctx.beginPath();
		for (const from of [start, middle]) {
			move(plane, from, low);
			line(plane, from + step / 2, high);
			move(plane, from, high);
			line(plane, from + step / 2, low);
		}
		for (const r of [low, high]) {
			move(plane, start, r);
			line(plane, middle, r);
			line(plane, end, r);
		}
		stroke(theme.mesh, 0.45, 0.16 + near * 0.24);

		ctx.beginPath();
		for (let a = start; a < end - 0.01; a += tickStep) {
			if (a % 30 === 0) continue;
			const length = HALF * (a % 10 === 0 ? 0.45 : a % 5 === 0 ? 0.33 : 0.2);
			move(plane, a, outer);
			line(plane, a, outer - length);
			move(plane, a, inner);
			line(plane, a, inner + length * 0.6);
		}
		stroke(theme.tick, 0.55, 0.28 + near * 0.45);
		if (start % 30 === 0) {
			ctx.beginPath();
			move(plane, start, inner);
			line(plane, start, outer);
			stroke(theme.rim, 1, 0.45 + near * 0.5);
		}

		ctx.beginPath();
		for (const r of [inner, outer]) {
			move(plane, start, r);
			line(plane, middle, r);
			line(plane, end, r);
		}
		stroke(theme.glow, 4.5 * unit, 0.07 + near * 0.15);
		stroke(theme.rim, 0.75 + near * 0.6, 0.5 + near * 0.5);
	}

	// Zodiac signs lie in the ribbon plane and always read from the visible side.
	function paintSign({ plane, sign, p, z }) {
		const flip = plane.facing > 0 ? -1 : 1;
		ctx.save();
		ctx.transform(flip * p.tx, flip * p.ty, -p.rx, -p.ry, p.x, p.y);
		ctx.font = `${scale * HALF * 1.15}px ${SYMBOLS}`;
		ctx.fillStyle = theme.ink;
		alpha(0.22 + clamp((z + 1) / 2, 0, 1) * 0.3);
		ctx.fillText(plain(SIGNS[sign]), 0, 0);
		ctx.restore();
	}

	function describe(mark, index) {
		const plane = planes[mark?.ring];
		if (!plane || !Number.isFinite(mark.angle)) return null;
		const p = locate(plane, mark.angle, plane.radius);
		const mag = num(mark.mag, 3);
		const bright = clamp((4.2 - mag) / 5.5, 0, 1);
		let kind = 'point';
		let r = (0.8 + bright * 2.4) * unit;
		if (mark.planet) {
			kind = 'planet';
			r = Math.max(10, 13 * unit);
		} else if (mag <= 1.5) {
			kind = 'glyph';
			r = Math.max(9, (9 + bright * 4) * unit);
		} else if (mag <= 2.7) {
			kind = 'eye';
			r = Math.max(4, (3.5 + bright * 6) * unit);
		}
		const color = mark.color || theme.rim;
		return { mark, index, p, x: p.x, y: p.y, z: p.z, r, kind, color, plane };
	}

	function almond(r, height) {
		ctx.beginPath();
		ctx.moveTo(-r, 0);
		ctx.quadraticCurveTo(0, -height, r, 0);
		ctx.quadraticCurveTo(0, height, -r, 0);
		ctx.closePath();
	}

	function paintMark(item, strong) {
		const { x, y, r, kind, color, mark, p, plane } = item;
		const near = clamp((item.z + 1) / 2, 0, 1);
		const fade = strong ? 1 : 0.58 + near * 0.42;
		ctx.fillStyle = color;
		for (const [spread, opacity] of [
			[2.1, 0.06],
			[1.6, 0.1],
			[1.25, 0.14]
		]) {
			alpha(opacity * fade * (strong ? 1.8 : 1));
			disc(x, y, r * spread + (strong ? 2 : 0));
			ctx.fill();
		}
		if (kind === 'point') {
			ctx.fillStyle = dark ? color : theme.ink;
			alpha(fade);
			disc(x, y, strong ? Math.max(r, 2.5) : r);
			ctx.fill();
		} else if (kind === 'planet') {
			ctx.fillStyle = '#0a1233';
			alpha(strong ? 1 : 0.82 + near * 0.18);
			disc(x, y, r);
			ctx.fill();
			stroke(color, 1.5, fade);
			disc(x, y, r + 2.2);
			stroke(theme.rim, 0.65, fade * 0.8);
			ctx.fillStyle = color;
			alpha(strong ? 1 : 0.85 + near * 0.15);
			ctx.font = `${r * 1.5}px ${SYMBOLS}`;
			ctx.fillText(plain(mark.glyph), x, y + r * 0.06);
		} else {
			const large = kind === 'glyph';
			const height = r * (large ? 1.5 : 0.75 + 0.45 * Math.abs(plane.facing));
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(Math.atan2(p.ty, p.tx));
			if (large) {
				ctx.beginPath();
				for (let i = -2; i <= 2; i++) {
					for (const side of [-1, 1]) {
						ctx.moveTo(i * r * 0.27, side * r * (0.93 - Math.abs(i) * 0.1));
						ctx.lineTo(i * r * 0.38, side * r * (1.25 - Math.abs(i) * 0.14));
					}
				}
				stroke(theme.rim, 0.7, fade * 0.7);
			}
			almond(r * 1.15, height);
			ctx.fillStyle = theme.eye;
			alpha(fade * 0.95);
			ctx.fill();
			stroke(theme.rim, large ? 1.15 : 0.8, fade);
			ctx.restore();
			ctx.fillStyle = color;
			alpha(fade);
			disc(x, y, large ? r * 0.68 : height * 0.34);
			ctx.fill();
			if (large) {
				stroke(theme.rim, 0.6, fade);
				ctx.fillStyle = '#0a1233';
				ctx.font = `bold ${r * 1.18}px ${SYMBOLS}`;
				ctx.fillText(plain(mark.glyph), x, y + r * 0.05);
			} else {
				ctx.fillStyle = dark ? '#ffffff' : theme.ink;
				disc(x, y, Math.max(0.6, height * 0.13));
				ctx.fill();
			}
		}
		if (strong) {
			disc(x, y, r + 5);
			stroke(theme.rim, 1.4, 1);
		}
	}

	function shorten(value, limit) {
		if (ctx.measureText(value).width <= limit) return value;
		const letters = Array.from(value);
		while (letters.length && ctx.measureText(letters.join('') + '…').width > limit) letters.pop();
		return letters.join('').trimEnd() + '…';
	}
	function overlap(a, b) {
		const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
		const y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
		return x > 0 && y > 0 ? x * y : 0;
	}
	function placeLabel(item, obstacles) {
		ctx.font = `600 13px ${SANS}`;
		const name = String(item.mark.name || item.mark.glyph || '');
		const text = shorten(name, Math.max(10, w - 40));
		const bw = ctx.measureText(text).width + 24;
		const bh = 30;
		const gap = item.r + 18;
		let best = null;
		for (const dx of [1, -1, 0]) {
			for (const dy of [-1, 1]) {
				const wantX = item.x + dx * gap * 0.8 - (dx < 0 ? bw : dx === 0 ? bw / 2 : 0);
				const wantY = item.y + dy * gap - (dy < 0 ? bh : 0);
				const box = {
					x: clamp(wantX, 8, Math.max(8, w - bw - 8)),
					y: clamp(wantY, 8, Math.max(8, h - bh - 8)),
					w: bw,
					h: bh
				};
				let cost = Math.abs(box.x - wantX) + Math.abs(box.y - wantY);
				cost += dx * (item.x - cx) < 0 ? 12 : 0;
				cost += dy * (item.y - cy) < 0 ? 8 : 0;
				for (const other of obstacles) cost += overlap(box, other) * 5;
				if (!best || cost < best.cost) best = { ...box, cost, text, item };
			}
		}
		return best;
	}
	function paintLeader({ x, y, w: bw, h: bh, item }) {
		const ex = clamp(item.x, x + 8, x + bw - 8);
		const ey = clamp(item.y, y, y + bh);
		const length = Math.hypot(ex - item.x, ey - item.y);
		const from = item.r + 5;
		if (length <= from) return;
		ctx.beginPath();
		ctx.moveTo(item.x + ((ex - item.x) * from) / length, item.y + ((ey - item.y) * from) / length);
		ctx.lineTo(ex, ey);
		stroke(theme.label, 4, 0.75);
		stroke(theme.rim, 1.3, 1);
	}
	function paintLabel({ x, y, w: bw, h: bh, text }) {
		const c = 8;
		ctx.beginPath();
		ctx.moveTo(x + c, y);
		ctx.lineTo(x + bw - c, y);
		ctx.quadraticCurveTo(x + bw, y, x + bw, y + c);
		ctx.lineTo(x + bw, y + bh - c);
		ctx.quadraticCurveTo(x + bw, y + bh, x + bw - c, y + bh);
		ctx.lineTo(x + c, y + bh);
		ctx.quadraticCurveTo(x, y + bh, x, y + bh - c);
		ctx.lineTo(x, y + c);
		ctx.quadraticCurveTo(x, y, x + c, y);
		ctx.closePath();
		ctx.fillStyle = theme.label;
		alpha(0.96);
		ctx.fill();
		stroke(theme.rim, 1, 0.9);
		ctx.font = `600 13px ${SANS}`;
		ctx.textAlign = 'left';
		ctx.fillStyle = theme.text;
		alpha(1);
		ctx.fillText(text, x + 12, y + bh / 2 + 0.5);
		ctx.textAlign = 'center';
	}

	ctx.save();
	ctx.setTransform(backingW / w, 0, 0, backingH / h, 0, 0);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineCap = 'butt';
	ctx.lineJoin = 'round';
	paintSky();

	const scene = [{ z: 0, paint: paintFlare }];
	for (const plane of planes) {
		if (!plane) continue;
		for (let start = 0; start < 360; start += step) {
			const { z } = locate(plane, start + step / 2, plane.radius);
			scene.push({ z, paint: () => paintSegment({ plane, start, z }) });
		}
		if (Math.abs(plane.facing) < 0.12) continue;
		for (let sign = 0; sign < 12; sign++) {
			const p = locate(plane, sign * 30 + 15, plane.radius);
			const z = p.z;
			scene.push({ z: z + plane.radius * 0.07, paint: () => paintSign({ plane, sign, p, z }) });
		}
	}

	const visible = marks.map(describe).filter((m) => m && m.x > -30 && m.x < w + 30 && m.y > -30 && m.y < h + 30);
	const chosen = [...new Set([selected, hover])]
		.map((index) => visible.find((item) => item.index === index))
		.filter(Boolean);
	const targets = [];
	for (const item of visible) {
		if (chosen.includes(item)) continue;
		// The bias keeps a marker above neighbouring pieces of its own ribbon.
		scene.push({ z: item.z + item.plane.radius * 0.1, item, paint: () => paintMark(item, false) });
	}
	scene.sort((a, b) => a.z - b.z);
	for (const entry of scene) {
		entry.paint();
		if (entry.item) targets.push(entry.item);
	}

	const obstacles = chosen.map(({ x, y, r }) => ({
		x: x - r - 6,
		y: y - r - 6,
		w: r * 2 + 12,
		h: r * 2 + 12
	}));
	const labels = chosen.map((item) => {
		const label = placeLabel(item, obstacles);
		obstacles.push(label);
		return label;
	});
	labels.forEach(paintLeader);
	for (const item of chosen) {
		paintMark(item, true);
		targets.push(item);
	}
	labels.forEach(paintLabel);
	ctx.restore();

	const reach = small ? 22 : 14;
	function labelAt(x, y, pad) {
		for (let i = labels.length - 1; i >= 0; i--) {
			const b = labels[i];
			if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) {
				return b.item.index;
			}
		}
		return -1;
	}

	return function hit(x, y) {
		if (!(x >= 0 && x <= w && y >= 0 && y <= h)) return -1;
		const label = labelAt(x, y, 0);
		if (label >= 0) return label;
		let nearest = -1;
		let best = Infinity;
		for (let i = targets.length - 1; i >= 0; i--) {
			const { x: mx, y: my, r, index } = targets[i];
			const distance = Math.hypot(x - mx, y - my);
			if (distance <= r) return index;
			if (distance <= Math.max(reach, r + 6) && distance - r < best) {
				best = distance - r;
				nearest = index;
			}
		}
		return nearest >= 0 ? nearest : labelAt(x, y, 7);
	};
}
