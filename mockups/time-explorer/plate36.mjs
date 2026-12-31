// plate36.mjs
const TAU = Math.PI * 2;
const BAND = 0.84; // inner edge of the zodiac band, relative to the ecliptic circle
const JUMP = 0.4; // a longer step between neighbours is a break in the curve
const SYMBOLS = '"Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", serif';
const DARK = {
	rim: '#0b1730',
	plate: '#101f40',
	core: '#1a2d57',
	line: '#d8b566',
	text: '#f0dcaa',
	horizon: '#ffe3a0',
	band: 'rgba(216,181,102,0.13)',
	star: '#fff6dc',
	disc: '#0a142b'
};
const LIGHT = {
	rim: '#eadfc6',
	plate: '#f4ecd9',
	core: '#fffaf0',
	line: '#8a6230',
	text: '#533714',
	horizon: '#a4500f',
	band: 'rgba(138,98,48,0.13)',
	star: '#5b3f1c',
	disc: '#fffaf0'
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const finite = (p) => !!p && Number.isFinite(p.x) && Number.isFinite(p.y);
const inside = (p) => finite(p) && Math.hypot(p.x, p.y) <= 1.001;
const textGlyph = (g) => String(g ?? '').replace(/[\uFE0E\uFE0F]/g, '') + '\uFE0E';

export function plate36(canvas, options) {
	const { dark = false, selected = -1, hover = -1, planets = [], stars = [] } = options;
	const { grid = [], belt = [], signs = [], roll = 0, lat } = options;
	const w = canvas.clientWidth,
		h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w > 0 && h > 0)) return () => -1;
	const dpr = Math.max(1, globalThis.devicePixelRatio || 1);
	const bw = Math.round(w * dpr),
		bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.clearRect(0, 0, w, h);

	const c = dark ? DARK : LIGHT;
	const size = Math.min(w, h),
		cx = w / 2,
		cy = h / 2;
	const outer = size / 2 - 3,
		ring = clamp(size * 0.065, 18, 42),
		R = outer - ring;
	const turn = ((Number.isFinite(roll) ? roll : 0) * Math.PI) / 180;
	const cos = Math.cos(turn),
		sin = Math.sin(turn);
	// Points rotate with the plate; text is placed at rotated points but stays upright.
	const at = (p) => [cx + R * (p.x * cos - p.y * sin), cy + R * (p.x * sin + p.y * cos)];

	const pen = (color, width, alpha = 1) => {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.globalAlpha = alpha;
	};
	const circle = (x, y, r) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
	};
	const line = (a, b) => {
		ctx.beginPath();
		ctx.moveTo(...at(a));
		ctx.lineTo(...at(b));
		ctx.stroke();
	};
	const curve = (points) => {
		let last = null;
		ctx.beginPath();
		for (const p of points ?? []) {
			if (!finite(p)) {
				last = null;
				continue;
			}
			const joined = last && Math.hypot(p.x - last.x, p.y - last.y) <= JUMP;
			if (joined) ctx.lineTo(...at(p));
			else ctx.moveTo(...at(p));
			last = p;
		}
		ctx.stroke();
	};
	const write = (text, x, y, font, color, align = 'center') => {
		ctx.font = font;
		ctx.fillStyle = color;
		ctx.textAlign = align;
		ctx.textBaseline = 'middle';
		ctx.fillText(text, x, y);
	};

	ctx.save();
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';

	// Rim and plate
	circle(cx, cy, outer);
	ctx.fillStyle = c.rim;
	ctx.fill();
	pen(c.line, 1.5);
	ctx.stroke();
	const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
	glow.addColorStop(0, c.core);
	glow.addColorStop(1, c.plate);
	circle(cx, cy, R);
	ctx.fillStyle = glow;
	ctx.fill();

	// Hour angle scale: 12 at the top, 18 right, 24 at the bottom, 6 left
	const perHour = size < 420 ? 4 : 12;
	const hourFont = `600 ${clamp(size * 0.022, 9, 15)}px Georgia, serif`;
	for (let i = 0; i < 24 * perHour; i++) {
		const a = ((i / perHour - 12) * TAU) / 24;
		const dir = (r) => ({ x: (Math.sin(a) * r) / R, y: (-Math.cos(a) * r) / R });
		const whole = i % perHour === 0,
			half = i % (perHour / 2) === 0;
		pen(c.line, whole ? 1.3 : 0.7, whole ? 1 : 0.65);
		line(dir(R), dir(R + ring * (whole ? 0.3 : half ? 0.22 : 0.13)));
		if (!whole) continue;
		ctx.globalAlpha = 1;
		write(String(i / perHour || 24), ...at(dir(R + ring * 0.64)), hourFont, c.text);
	}

	// Everything projected is clipped at the outer tropic
	ctx.save();
	circle(cx, cy, R);
	ctx.clip();
	pen(c.line, 0.7, dark ? 0.3 : 0.38);
	grid.slice(1).forEach(curve);
	pen(c.line, 0.9, 0.6);
	const equator = Math.tan(((90 - (options.eps ?? 23.44)) * Math.PI) / 360);
	for (const r of [equator, equator * equator]) {
		circle(cx, cy, r * R);
		ctx.stroke();
	}
	line({ x: -1, y: 0 }, { x: 1, y: 0 });
	pen(c.line, 1.5, 0.9);
	line({ x: 0, y: -1 }, { x: 0, y: 1 }); // meridian

	// Zodiac band, concentric with the ecliptic circle
	const known = belt.filter(finite);
	if (known.length) {
		const xs = known.map((p) => p.x),
			ys = known.map((p) => p.y);
		const mx = (Math.min(...xs) + Math.max(...xs)) / 2;
		const my = (Math.min(...ys) + Math.max(...ys)) / 2;
		const inward = (p, k) => ({ x: mx + (p.x - mx) * k, y: my + (p.y - my) * k });
		const inner = belt.map((p) => (finite(p) ? inward(p, BAND) : null));
		ctx.globalAlpha = 1;
		if (known.length === belt.length) {
			ctx.beginPath();
			for (const edge of [belt, inner]) {
				edge.forEach((p, i) => (i ? ctx.lineTo(...at(p)) : ctx.moveTo(...at(p))));
				ctx.closePath();
			}
			ctx.fillStyle = c.band;
			ctx.fill('evenodd');
		}
		pen(c.line, 1.4);
		curve([...belt, belt[0]]);
		pen(c.line, 0.9, 0.8);
		curve([...inner, inner[0]]);
		const step = size < 520 ? 5 : 1;
		for (let i = 0; i < belt.length; i += step) {
			if (!finite(belt[i])) continue;
			const cusp = i % 30 === 0;
			pen(c.line, cusp ? 1.2 : 0.6, cusp ? 1 : 0.7);
			line(belt[i], inward(belt[i], cusp ? BAND : i % 10 === 0 ? 0.95 : i % 5 === 0 ? 0.965 : 0.98));
		}
		const signFont = `${clamp(R * 0.068, 9, 25)}px ${SYMBOLS}`;
		ctx.globalAlpha = 1;
		signs.slice(0, 12).forEach((sign, i) => {
			const p = belt[i * 30 + 15];
			if (finite(p)) write(textGlyph(sign), ...at(inward(p, 0.905)), signFont, c.text);
		});
	}

	pen(c.horizon, clamp(size * 0.004, 1.8, 3.2));
	if (grid[0]) curve(grid[0]);
	ctx.restore();

	// A body whose centre is beyond the tropic is off the plate, so it is neither drawn nor hit.
	const radius = clamp(size * 0.024, 9, 17);
	const bodies = planets.flatMap((p, index) => {
		if (!inside(p)) return [];
		const [x, y] = at(p);
		return [{ ...p, x, y, index }];
	});

	// Stars, brightest first, with labels only where they fit
	const maxLabels = size < 400 ? 4 : size < 650 ? 8 : 14;
	const starPx = clamp(size * 0.018, 9, 12);
	const mag = (s) => (Number.isFinite(s.mag) ? s.mag : 6);
	const taken = bodies.map((b) => [b.x - radius, b.y - radius, b.x + radius, b.y + radius]);
	let labels = 0;
	for (const s of stars.filter(inside).sort((a, b) => mag(a) - mag(b))) {
		const [x, y] = at(s);
		const r = clamp(2.6 - mag(s) * 0.45, 0.7, 3.4) * clamp(size / 600, 0.75, 1.25);
		ctx.globalAlpha = clamp(1.05 - mag(s) * 0.12, 0.4, 1);
		circle(x, y, r);
		ctx.fillStyle = c.star;
		ctx.fill();
		if (!s.name || labels >= maxLabels) continue;
		ctx.font = `italic ${starPx}px Georgia, serif`;
		const width = ctx.measureText(s.name).width,
			gap = r + 4;
		for (const side of [1, -1]) {
			const left = side > 0 ? x + gap : x - gap - width;
			const box = [left, y - starPx * 0.6, left + width, y + starPx * 0.6];
			const far = Math.max(Math.abs(box[0] - cx), Math.abs(box[2] - cx));
			const fits = Math.hypot(far, Math.abs(y - cy) + starPx * 0.6) < R;
			const clear = taken.every((t) => box[2] < t[0] || box[0] > t[2] || box[3] < t[1] || box[1] > t[3]);
			if (!fits || !clear) continue;
			ctx.globalAlpha = 0.85;
			write(s.name, left, y, ctx.font, c.text, 'left');
			taken.push(box);
			labels++;
			break;
		}
	}

	// Planets, with the hovered and selected ones on top
	const rank = (b) => (b.index === selected ? 2 : b.index === hover ? 1 : 0);
	for (const b of [...bodies].sort((a, z) => rank(a) - rank(z))) {
		const level = rank(b),
			r = radius * (level ? 1.15 : 1),
			color = b.color || c.line;
		ctx.save();
		ctx.globalAlpha = 1;
		ctx.shadowColor = color;
		ctx.shadowBlur = (level === 2 ? 22 : level ? 16 : dark ? 10 : 5) * dpr;
		circle(b.x, b.y, r);
		ctx.fillStyle = c.disc;
		ctx.fill();
		pen(color, level ? 2.2 : 1.4);
		ctx.stroke();
		ctx.restore();
		ctx.globalAlpha = 1;
		write(textGlyph(b.glyph), b.x, b.y, `${r * 1.35}px ${SYMBOLS}`, color);
		if (level === 2) {
			pen(c.horizon, 1.4);
			circle(b.x, b.y, r + 4);
			ctx.stroke();
		}
	}

	// Pole pin and the latitude the plate is cut for
	ctx.globalAlpha = 1;
	circle(cx, cy, clamp(size * 0.006, 2, 4));
	ctx.fillStyle = c.line;
	ctx.fill();
	if (Number.isFinite(lat)) {
		const font = `${clamp(size * 0.02, 9, 13)}px Georgia, serif`;
		write(`φ ${lat.toFixed(1)}°`, cx - size / 2 + 4, cy + size / 2 - 9, font, c.text, 'left');
	}
	ctx.restore();

	const reach = Math.max(22, radius + 6); // at least a 44px touch target
	return (x, y) => {
		let best = -1,
			nearest = reach;
		for (const b of bodies) {
			const d = Math.hypot(b.x - x, b.y - y);
			if (d < nearest || (d === nearest && b.index === selected)) {
				nearest = d;
				best = b.index;
			}
		}
		return best;
	};
}
