// sight38.mjs
// "Why retrograde": tilted orthographic solar system with a geocentric zodiac ring.
// Angles are in degrees. tilt 0 is face-on; larger values lean the ecliptic away.
// Positive roll turns the scene counter-clockwise, the direction of rising longitude.
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
export const RING_OUTER = 1.24;
export const HIT_RADIUS = 12;

const DARK = {
	bg0: '#17264d',
	bg1: '#050a1a',
	gold: '#e3bd6c',
	goldHi: '#fff0c2',
	band: 'rgba(227,189,108,.09)',
	alt: 'rgba(227,189,108,.07)',
	active: 'rgba(255,224,150,.2)',
	rim: '#59451f',
	text: '#f6e9c9',
	star: '#dfe8ff',
	retro: '#ff6b5e',
	direct: '#f7cf77',
	earth: '#69b4ff',
	earthLo: '#174a94',
	glow: 'rgba(255,190,80,',
	starAlpha: 0.75
};
const LIGHT = {
	bg0: '#fffdf5',
	bg1: '#eee2c9',
	gold: '#8a6428',
	goldHi: '#b98a3d',
	band: 'rgba(138,100,40,.1)',
	alt: 'rgba(138,100,40,.08)',
	active: 'rgba(176,124,40,.26)',
	rim: '#c4a56f',
	text: '#49341a',
	star: '#a07a3c',
	retro: '#b8322a',
	direct: '#94681a',
	earth: '#3f86c9',
	earthLo: '#1d4f86',
	glow: 'rgba(224,146,30,',
	starAlpha: 0.3
};

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const norm360 = (a) => ((a % 360) + 360) % 360;
export const geoLongitude = (earth, planet) => norm360(Math.atan2(planet[1] - earth[1], planet[0] - earth[0]) / RAD);
export const signIndex = (lon) => Math.floor(norm360(lon) / 30);
export const isRetrograde = (speed) => speed < 0;
export const ringPoint = (earth, lon, radius) => [
	earth[0] + radius * Math.cos(lon * RAD),
	earth[1] + radius * Math.sin(lon * RAD)
];

export function formatLongitude(lon, signs, short = false) {
	const minutes = Math.floor(norm360(lon) * 60 + 1e-6) % 21600;
	const degree = Math.floor(minutes / 60);
	const name = signs[Math.floor(degree / 30)];
	return `${degree % 30}°${String(minutes % 60).padStart(2, '0')}′ ${short ? name.slice(0, 3) : name}`;
}

// Triangle-inequality bound: encloses every orbit and stays steady as Earth moves.
export function ringRadius(earth, paths = []) {
	const own = Math.hypot(earth[0], earth[1]);
	let far = own;
	for (const path of paths) for (const p of path) far = Math.max(far, Math.hypot(p[0], p[1]));
	return 1.06 * (own + far) || 1;
}

// One linear projection for everything, so straight sight lines stay straight.
export function createView({ w, h, roll = 0, tilt = 32, earth, radius }) {
	const squash = Math.cos(clamp(tilt, -80, 80) * RAD);
	const outer = Math.max(1, Math.min(w / 2 - 10, (h / 2 - 10) / squash));
	const scale = outer / (radius * RING_OUTER);
	const c = Math.cos(roll * RAD);
	const s = Math.sin(roll * RAD);
	const project = ([px, py]) => {
		const x = px - earth[0];
		const y = py - earth[1];
		return [w / 2 + scale * (x * c - y * s), h / 2 - scale * squash * (x * s + y * c)];
	};
	return { cx: w / 2, cy: h / 2, radius, outer, scale, squash, project };
}

export function sightView(w, h, { roll, tilt, earth, planet, earthPath = [], planetPath = [], fans = [] }) {
	const samples = fans.flatMap((f) => [f.earth, f.planet]);
	const radius = ringRadius(earth, [earthPath, planetPath, [planet], samples]);
	return createView({ w, h, roll, tilt, earth, radius });
}

export const tickStep = (radiusPx) => (radiusPx >= 170 ? 1 : radiusPx >= 60 ? 5 : 10);
export const tickLength = (deg) =>
	deg % 30 === 0 ? RING_OUTER - 1 : deg % 10 === 0 ? 0.05 : deg % 5 === 0 ? 0.035 : 0.02;
export const uprightAngle = (a) => (Math.cos(a) < 0 ? Math.atan2(-Math.sin(a), -Math.cos(a)) : a);
export const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function placeLabel(x, y, w, h, gap, boxes, width, height) {
	const dirs = [
		[1, 0],
		[-1, 0],
		[0, -1],
		[0, 1],
		[1, -1],
		[-1, -1],
		[1, 1],
		[-1, 1]
	];
	for (const g of [gap, gap * 2, gap * 3]) {
		for (const [dx, dy] of dirs) {
			const box = { x: x + dx * (w / 2 + g) - w / 2, y: y + dy * (h / 2 + g) - h / 2, w, h };
			const inside = box.x >= 3 && box.y >= 3 && box.x + w <= width - 3 && box.y + h <= height - 3;
			if (inside && !boxes.some((b) => overlaps(box, b))) return box;
		}
	}
	return {
		x: clamp(x + gap, 3, Math.max(3, width - w - 3)),
		y: clamp(y - h / 2, 3, Math.max(3, height - h - 3)),
		w,
		h
	};
}

export function nearestIndex(points, x, y, limit = HIT_RADIUS) {
	let best = -1;
	let distance = limit;
	points.forEach(([px, py], i) => {
		const d = Math.hypot(px - x, py - y);
		if (d < distance || (best < 0 && d === distance)) [best, distance] = [i, d];
	});
	return best;
}

// Seeded, so stars do not flicker when the scene is redrawn.
export function starField(count, seed = 38) {
	let n = seed;
	const next = () => (n = (n * 16807) % 2147483647) / 2147483647;
	next();
	return Array.from({ length: count }, () => ({
		x: next(),
		y: next(),
		r: 0.35 + next() * 0.8,
		a: 0.25 + next() * 0.75
	}));
}

export function sight38(canvas, scene) {
	const { dark, signs, earth, planet, fans = [], earthPath = [], planetPath = [], color, glyph, speed } = scene;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	if (!(w > 0 && h > 0)) return withAlias(() => -1);
	const dpr = globalThis.devicePixelRatio || 1;
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	const ctx = canvas.getContext('2d');
	const pal = dark ? DARK : LIGHT;
	const view = sightView(w, h, scene);
	const { cx, cy, radius, scale, squash, project } = view;
	const rp = radius * scale;
	const lon = geoLongitude(earth, planet);
	const at = (deg, k = 1) => project(ringPoint(earth, deg, radius * k));
	const rayColor = (v) => (isRetrograde(v) ? pal.retro : pal.direct);
	const samples = fans.map((f) => project(f.planet));

	const trace = (points, close = false) => {
		ctx.beginPath();
		points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
		if (close) ctx.closePath();
	};
	const stroke = (style, width, alpha = 1) => {
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = style;
		ctx.lineWidth = width;
		ctx.stroke();
		ctx.globalAlpha = 1;
	};
	const dot = ([x, y], r, fill, alpha = 1) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		ctx.globalAlpha = alpha;
		ctx.fillStyle = fill;
		ctx.fill();
		ctx.globalAlpha = 1;
	};
	const radial = (x, y, r, stops) => {
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		stops.forEach(([o, c]) => g.addColorStop(o, c));
		return g;
	};
	const ellipse = (k, dy = 0) => ctx.ellipse(cx, cy + dy, rp * k, rp * k * squash, 0, 0, TAU);

	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.save();
	ctx.lineCap = ctx.lineJoin = 'round';
	ctx.fillStyle = radial(cx, cy, Math.hypot(w, h) * 0.55, [
		[0, pal.bg0],
		[1, pal.bg1]
	]);
	ctx.fillRect(0, 0, w, h);
	for (const s of starField(Math.round(clamp((w * h) / 6000, 18, 110)))) {
		dot([s.x * w, s.y * h], s.r, pal.star, s.a * pal.starAlpha);
	}

	// Zodiac ring: a lower rim for depth, then band, sectors, edges and ticks.
	const drop = rp * 0.028 * Math.abs(Math.sin((scene.tilt ?? 32) * RAD));
	ctx.beginPath();
	ellipse(RING_OUTER, drop);
	stroke(pal.rim, 2, 0.8);
	ctx.beginPath();
	ellipse(RING_OUTER);
	ctx.moveTo(cx + rp, cy);
	ellipse(1);
	ctx.fillStyle = pal.band;
	ctx.fill('evenodd');
	for (let i = 0; i < 12; i++) {
		if (i % 2 && i !== signIndex(lon)) continue;
		const arc = Array.from({ length: 11 }, (_, j) => i * 30 + j * 3);
		trace([...arc.map((d) => at(d)), ...arc.reverse().map((d) => at(d, RING_OUTER))], true);
		ctx.fillStyle = i === signIndex(lon) ? pal.active : pal.alt;
		ctx.fill();
	}
	const metal = ctx.createLinearGradient(0, cy - rp * squash, 0, cy + rp * squash);
	[
		[0, pal.gold],
		[0.5, pal.goldHi],
		[1, pal.gold]
	].forEach(([o, c]) => metal.addColorStop(o, c));
	for (const [k, width] of [
		[1, 1.5],
		[RING_OUTER, 1.1]
	]) {
		ctx.beginPath();
		ellipse(k);
		stroke(metal, width);
	}
	for (let d = 0; d < 360; d += tickStep(rp)) {
		trace([at(d), at(d, 1 + tickLength(d))]);
		stroke(pal.gold, d % 30 === 0 ? 1.2 : 0.7, d % 10 === 0 ? 0.95 : 0.6);
	}

	for (const [path, tone] of [
		[earthPath, pal.earth],
		[planetPath, color]
	]) {
		if (path.length < 2) continue;
		trace(path.map(project), true);
		stroke(tone, 4, 0.1);
		stroke(tone, 1, 0.7);
	}

	// Past rays stop at the planet. Ring dots carry each date's exact longitude, because
	// a ray from another Earth position would cross this Earth-centred ring at the wrong tick.
	const density = clamp(9 / Math.max(1, fans.length), 0.14, 0.5);
	fans.forEach((f, i) => {
		const near = 1 - Math.abs((2 * i) / Math.max(1, fans.length - 1) - 1);
		const tone = rayColor(f.speed);
		trace([project(f.earth), samples[i]]);
		stroke(tone, 0.9, density * (0.5 + 0.5 * near));
		dot(project(f.earth), 1.1, pal.earth, 0.55);
		dot(samples[i], 1.9, tone, 0.8);
		dot(at(geoLongitude(f.earth, f.planet)), 1.5, tone, 0.75);
	});

	const sun = project([0, 0]);
	const sunR = clamp(scale * 0.09, 3.5, 12);
	dot(
		sun,
		sunR * 5,
		radial(...sun, sunR * 5, [
			[0, `${pal.glow}.65)`],
			[0.35, `${pal.glow}.2)`],
			[1, `${pal.glow}0)`]
		])
	);
	dot(
		sun,
		sunR,
		radial(...sun, sunR, [
			[0, '#fffbe6'],
			[0.55, '#ffdc7a'],
			[1, '#f3a52f']
		])
	);

	// Current sight line: Earth through planet to the exact longitude on the ring.
	const home = project(earth);
	const target = at(lon);
	const body = project(planet);
	const tone = rayColor(speed);
	trace([home, target]);
	stroke(tone, 9, 0.12);
	stroke(tone, 4.5, 0.25);
	ctx.shadowColor = tone;
	ctx.shadowBlur = dark ? 12 * dpr : 0;
	stroke(tone, 1.9);
	dot(target, 4, tone);
	ctx.shadowBlur = 0;
	dot(target, 1.6, pal.goldHi);

	const earthR = clamp(scale * 0.05, 3, 7);
	dot(home, earthR * 2.3, pal.earth, 0.2);
	dot(
		home,
		earthR,
		radial(home[0], home[1], earthR, [
			[0, pal.earth],
			[1, pal.earthLo]
		])
	);
	const planetR = clamp(w / 62, 8, 13);
	dot(body, planetR * 1.7, color, 0.18);
	dot(body, planetR, pal.bg1);
	stroke(color, 1.6);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.font = `${Math.round(planetR * 1.5)}px "Noto Sans Symbols 2","Segoe UI Symbol","Apple Symbols",serif`;
	ctx.fillStyle = color;
	ctx.fillText(`${glyph}\uFE0E`, body[0], body[1] + 0.5);

	// Labels: ring names first, then body labels that avoid them and the sight line.
	const size = clamp(w / 60, 10, 14);
	const short = view.outer < 200 || view.outer * squash < 150;
	const around = ([x, y], r) => ({ x: x - r, y: y - r, w: r * 2, h: r * 2 });
	const boxes = [around(sun, sunR), around(home, earthR), around(body, planetR)];
	const steps = Math.max(1, Math.ceil(Math.hypot(target[0] - home[0], target[1] - home[1]) / 10));
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		boxes.push(around([home[0] + (target[0] - home[0]) * t, home[1] + (target[1] - home[1]) * t], 2));
	}
	ctx.font = `500 ${size}px Georgia,"Times New Roman",serif`;
	signs.forEach((name, i) => {
		const mid = i * 30 + 15;
		const [x, y] = at(mid, 1.14);
		const [a, b] = [at(mid - 1, 1.14), at(mid + 1, 1.14)];
		const angle = short ? 0 : uprightAngle(Math.atan2(b[1] - a[1], b[0] - a[0]));
		const label = short ? name.slice(0, 3) : name;
		const tw = ctx.measureText(label).width;
		const bw = tw * Math.abs(Math.cos(angle)) + size * Math.abs(Math.sin(angle));
		const bh = tw * Math.abs(Math.sin(angle)) + size * Math.abs(Math.cos(angle));
		boxes.push({ x: x - bw / 2, y: y - bh / 2, w: bw, h: bh });
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(angle);
		ctx.fillStyle = i === signIndex(lon) ? tone : pal.text;
		ctx.fillText(label, 0, 0);
		ctx.restore();
	});
	const tag = (label, [x, y], gap, fill, weight) => {
		ctx.font = `${weight} ${size}px system-ui,sans-serif`;
		const box = placeLabel(x, y, ctx.measureText(label).width + 4, size + 4, gap, boxes, w, h);
		boxes.push(box);
		ctx.strokeStyle = pal.bg1;
		ctx.lineWidth = 3.5;
		ctx.strokeText(label, box.x + box.w / 2, box.y + box.h / 2);
		ctx.fillStyle = fill;
		ctx.fillText(label, box.x + box.w / 2, box.y + box.h / 2);
	};
	tag(formatLongitude(lon, signs, short) + (isRetrograde(speed) ? ' ℞' : ''), target, 10, tone, 600);
	tag('Earth', home, earthR + 5, pal.text, 500);
	tag('Sun', sun, sunR + 5, pal.text, 500);
	ctx.restore();

	return withAlias((x, y) => nearestIndex(samples, x, y));
}

// Supports both `const hit = sight38(...)` and `const { hit } = sight38(...)`.
function withAlias(hit) {
	hit.hit = hit;
	return hit;
}
