// orbit36.mjs
const RAD = Math.PI / 180,
	TAU = Math.PI * 2;
const EARTH = 0.35,
	INNER = 0.88,
	LANES = [0.82, 0.74, 0.66]; // fractions of the outer ring radius
const GLYPHS = '"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols",sans-serif';
const DARK = {
	bg0: '#14213f',
	bg1: '#060b1a',
	ink: '#e9dcb8',
	gold: '#f0cb72',
	line: '232,195,106',
	disc: '#0a1228',
	sea0: '#2f659e',
	sea1: '#071530',
	land: '#f3d994',
	halo: '94,155,230',
	star: '#fff3cf',
	starAlpha: 0.85
};
const LIGHT = {
	bg0: '#fffdf6',
	bg1: '#f1e6cf',
	ink: '#4c3518',
	gold: '#8f5a1c',
	line: '128,84,36',
	disc: '#fffaf0',
	sea0: '#fffaf0',
	sea1: '#cfb88c',
	land: '#6e4519',
	halo: '176,126,60',
	star: '#a67c45',
	starAlpha: 0.45
};

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const hash = (n) => {
	const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
	return s - Math.floor(s);
};
// Fixed directions, so the sky turns with the scene and never flickers between frames.
const STARS = Array.from({ length: 320 }, (_, i) => {
	const z = hash(i) * 2 - 1,
		a = hash(i + 400) * TAU,
		q = Math.sqrt(1 - z * z);
	return {
		v: [q * Math.cos(a), q * Math.sin(a), z],
		size: 0.35 + hash(i + 800) ** 3 * 1.2,
		alpha: 0.3 + hash(i + 1200) * 0.7
	};
});
const DUST = Array.from({ length: 200 }, (_, i) => ({
	lon: hash(i + 1600) * 360,
	r: 0.89 + hash(i + 2000) * 0.1,
	alpha: 0.2 + hash(i + 2400) * 0.8
}));

export const norm = (angle) => ((angle % 360) + 360) % 360;
export const ecliptic = (lon) => [Math.cos(lon * RAD), Math.sin(lon * RAD), 0];

/** Geographic degrees -> ecliptic unit vector. `spin` is ramc - observer longitude. */
export function earthFrame(spin, eps) {
	const ce = Math.cos(eps * RAD),
		se = Math.sin(eps * RAD);
	return (longitude, latitude) => {
		const ra = (longitude + spin) * RAD,
			dec = latitude * RAD;
		const x = Math.cos(dec) * Math.cos(ra),
			y = Math.cos(dec) * Math.sin(ra),
			z = Math.sin(dec);
		return [x, y * ce + z * se, -y * se + z * ce];
	};
}

/** Ecliptic vector -> [right, up, towards the viewer]. Tilt 90 looks straight down the ecliptic pole. */
export function camera(roll, tilt) {
	const cr = Math.cos(roll * RAD),
		sr = Math.sin(roll * RAD),
		ct = Math.cos(tilt * RAD),
		st = Math.sin(tilt * RAD);
	return ([x, y, z]) => {
		const depth = x * sr + y * cr;
		return [x * cr - y * sr, depth * st + z * ct, z * st - depth * ct];
	};
}

/** Splits projected unit-sphere points into front-facing runs that end exactly on the limb. */
export function visibleRuns(points) {
	const runs = [];
	let run = null;
	points.forEach((p, i) => {
		const q = points[i - 1],
			shown = p[2] >= 0;
		if (q && q[2] >= 0 !== shown) {
			const t = q[2] / (q[2] - p[2]),
				x = q[0] + (p[0] - q[0]) * t,
				y = q[1] + (p[1] - q[1]) * t;
			const m = Math.hypot(x, y) || 1,
				edge = [x / m, y / m];
			if (shown) runs.push((run = [edge]));
			else {
				run.push(edge);
				run = null;
			}
		}
		if (shown) {
			if (!run) runs.push((run = []));
			run.push([p[0], p[1]]);
		}
	});
	return runs;
}

/** Gives planets that share a longitude separate radial lanes, without moving their longitude. */
export function assignLanes(longitudes, gap = 12) {
	const result = longitudes.map(() => 0),
		placed = [];
	const order = longitudes.map((lon, i) => ({ lon: norm(lon), i })).sort((a, b) => a.lon - b.lon || a.i - b.i);
	for (const { lon, i } of order) {
		let best = 0,
			room = -1;
		for (let lane = 0; lane < LANES.length; lane++) {
			const near = placed.filter((p) => p.lane === lane).map((p) => Math.abs(norm(p.lon - lon + 180) - 180));
			const free = Math.min(gap, ...near);
			if (free > room) {
				room = free;
				best = lane;
			}
		}
		result[i] = best;
		placed.push({ lon, lane: best });
	}
	return result;
}

export function orbit36(canvas, options = {}) {
	const {
		roll = 0,
		tilt = 34,
		dark = true,
		selected = -1,
		hover = -1,
		planets = [],
		land = [],
		lat = 0,
		lng = 0,
		ramc = 0,
		eps = 23.4393,
		offset = 0,
		asc = 0,
		signs = []
	} = options;
	const w = canvas.clientWidth || canvas.width,
		h = canvas.clientHeight || canvas.height;
	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const bw = Math.round(w * dpr),
		bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	const ctx = canvas.getContext('2d'),
		c = dark ? DARK : LIGHT;
	const size = Math.min(w, h),
		cx = w / 2,
		cy = h / 2,
		unit = clamp(size / 500, 0.65, 1.6);
	const font = clamp(size * 0.029, 8, 16),
		R = Math.max(20, size / 2 - font * 1.8 - 2),
		E = R * EARTH;
	const project = camera(roll, tilt),
		geo = earthFrame(ramc - lng, eps);
	const at = (v, k) => {
		const p = project(v);
		return [cx + p[0] * k, cy - p[1] * k, p[2] * k];
	};
	const zodiac = (lon, r) => at(ecliptic(lon + offset), r * R);
	const rgba = (alpha) => `rgba(${c.line},${alpha})`;
	const rising = Math.floor(norm(asc) / 30);

	const dot = (x, y, r) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
	};
	const stroke = (style, width) => {
		ctx.strokeStyle = style;
		ctx.lineWidth = width;
		ctx.stroke();
	};
	const glow = (color, blur) => {
		ctx.shadowColor = color;
		ctx.shadowBlur = blur * dpr;
	};
	const noGlow = () => glow('transparent', 0);
	const line = (a, b) => {
		ctx.moveTo(a[0], a[1]);
		ctx.lineTo(b[0], b[1]);
	};

	ctx.save();
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.globalAlpha = 1;
	ctx.lineCap = ctx.lineJoin = 'round';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	noGlow();

	ctx.clearRect(0, 0, w, h);
	const sky = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) / 2);
	sky.addColorStop(0, c.bg0);
	sky.addColorStop(1, c.bg1);
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);
	ctx.fillStyle = c.star;
	for (const star of STARS) {
		const [x, y, depth] = at(star.v, Math.hypot(w, h) * 0.52);
		if (depth > 0) continue;
		ctx.globalAlpha = star.alpha * c.starAlpha;
		dot(x, y, star.size * Math.sqrt(unit));
		ctx.fill();
	}
	ctx.globalAlpha = 1;

	const drawRing = (front) => {
		const here = (lon) => zodiac(lon, 1)[2] >= 0 === front;
		for (let sign = 0; sign < 12; sign++) {
			ctx.beginPath();
			for (let lon = sign * 30; lon < sign * 30 + 30; lon += 3) {
				if (!here(lon + 1.5)) continue;
				const a = zodiac(lon, INNER),
					b = zodiac(lon, 1),
					d = zodiac(lon + 3, 1),
					e = zodiac(lon + 3, INNER);
				line(a, b);
				ctx.lineTo(d[0], d[1]);
				ctx.lineTo(e[0], e[1]);
				ctx.closePath();
			}
			ctx.fillStyle = rgba(sign === rising ? 0.42 : sign % 2 ? 0.07 : 0.14);
			if (sign === rising) glow(c.gold, 14 * unit);
			ctx.fill();
			noGlow();
		}
		ctx.fillStyle = c.star;
		for (const speck of DUST) {
			if (!here(speck.lon)) continue;
			const p = zodiac(speck.lon, speck.r);
			ctx.globalAlpha = speck.alpha * c.starAlpha;
			dot(p[0], p[1], 0.65 * unit);
			ctx.fill();
		}
		ctx.globalAlpha = 1;
		ctx.beginPath();
		for (let lon = 0; lon < 360; lon += 3) {
			if (!here(lon + 1.5)) continue;
			line(zodiac(lon, INNER), zodiac(lon + 3, INNER));
			line(zodiac(lon, 1), zodiac(lon + 3, 1));
		}
		stroke(rgba(front ? 0.9 : 0.6), unit);
		const step = R > 250 ? 1 : R > 140 ? 2.5 : 5;
		ctx.beginPath();
		for (let lon = 0; lon < 360; lon += step) {
			if (lon % 30 === 0 || !here(lon)) continue;
			line(zodiac(lon, 1), zodiac(lon, lon % 10 === 0 ? 0.955 : lon % 5 === 0 ? 0.968 : 0.98));
		}
		stroke(rgba(front ? 0.7 : 0.45), 0.65 * unit);
		ctx.beginPath();
		for (let lon = 0; lon < 360; lon += 30) if (here(lon)) line(zodiac(lon, INNER), zodiac(lon, 1));
		stroke(rgba(0.95), 1.3 * unit);
		signs.slice(0, 12).forEach((name, i) => {
			const mid = i * 30 + 15;
			if (!here(mid)) return;
			const p = zodiac(mid, 1),
				a = zodiac(mid - 15, 1.06),
				b = zodiac(mid + 15, 1.06);
			const dx = b[0] - a[0],
				dy = b[1] - a[1],
				chord = Math.hypot(dx, dy),
				m = chord || 1;
			let nx = -dy / m,
				ny = dx / m,
				angle = Math.atan2(dy, dx);
			if (nx * (p[0] - cx) + ny * (p[1] - cy) < 0) {
				nx = -nx;
				ny = -ny;
			}
			if (Math.cos(angle) < 0) angle += Math.PI; // keep names upright
			const face = (px) => `${i === rising ? 700 : 500} ${px}px system-ui,sans-serif`;
			ctx.font = face(font);
			const width = ctx.measureText(name).width || 1;
			ctx.font = face(clamp((font * chord * 0.94) / width, 6.5, font));
			ctx.save();
			ctx.translate(p[0] + nx * font * 0.95, p[1] + ny * font * 0.95);
			ctx.rotate(angle);
			ctx.globalAlpha = Math.min(front ? 1 : 0.85, chord / (width * 0.6));
			ctx.fillStyle = i === rising ? c.gold : c.ink;
			ctx.fillText(name, 0, 0);
			ctx.restore();
		});
	};

	const lanes = assignLanes(planets.map((p) => p.lon)),
		radius = clamp(R * 0.046, 7, 17);
	const bodies = planets
		.map((planet, index) => {
			const [x, y, depth] = zodiac(planet.lon, LANES[lanes[index]]);
			const active = index === selected || index === hover;
			return { ...planet, index, x, y, depth, active, r: radius * (active ? 1.25 : 1) };
		})
		.sort((a, b) => a.depth - b.depth);
	const drawPlanets = (front) => {
		for (const p of bodies) {
			if (p.depth >= 0 !== front) continue;
			ctx.globalAlpha = p.active ? 0.95 : 0.45;
			ctx.beginPath();
			line([p.x, p.y], zodiac(p.lon, p.active ? 1 : INNER + 0.03));
			stroke(p.color, (p.active ? 1.6 : 0.9) * unit);
			ctx.globalAlpha = 1;
			glow(p.color, (p.active ? 24 : 13) * unit);
			dot(p.x, p.y, p.r);
			ctx.fillStyle = c.disc;
			ctx.fill();
			stroke(p.color, (p.active ? 2 : 1.25) * unit);
			noGlow();
			if (p.index === selected) {
				dot(p.x, p.y, p.r + 4 * unit);
				stroke(c.gold, 1.2 * unit);
			}
			ctx.fillStyle = p.color;
			ctx.font = `${p.r * 1.45}px ${GLYPHS}`;
			ctx.fillText(`${String(p.glyph).replace(/[\uFE0E\uFE0F]/g, '')}\uFE0E`, p.x, p.y + p.r * 0.05);
		}
	};

	// Leaves the observer along the horizon and bends to the rising degree, always outside the globe.
	const observer = geo(lng, lat),
		ascendant = ecliptic(asc + offset);
	const ray = Array.from({ length: 41 }, (_, i) => {
		const t = i / 40,
			u = 1 - t,
			along = t * u + INNER * t * t; // control point is half a ring radius out
		return at(
			observer.map((n, k) => n * EARTH * (1 - t * t) + ascendant[k] * along),
			R
		);
	});
	const drawRay = (front) => {
		ctx.beginPath();
		for (let i = 1; i < ray.length; i++) if (ray[i - 1][2] + ray[i][2] >= 0 === front) line(ray[i - 1], ray[i]);
		stroke(rgba(0.2), 6 * unit);
		glow(c.gold, 10 * unit);
		stroke(c.gold, 1.7 * unit);
		const tip = ray[ray.length - 1];
		if (tip[2] >= 0 === front) {
			dot(tip[0], tip[1], 3.2 * unit);
			ctx.fillStyle = c.gold;
			ctx.fill();
		}
		noGlow();
	};
	const drawAxis = (front) => {
		for (const latitude of [90, -90]) {
			const pole = geo(0, latitude),
				a = at(pole, E),
				b = at(pole, E * 1.3);
			if (b[2] >= 0 !== front) continue;
			ctx.beginPath();
			line(a, b);
			stroke(c.gold, 1.5 * unit);
			if (latitude > 0) {
				dot(b[0], b[1], 2.4 * unit);
				ctx.fillStyle = c.gold;
				ctx.fill();
			}
		}
	};
	const surface = (points) => {
		for (const run of visibleRuns(points.map(([longitude, latitude]) => project(geo(longitude, latitude)))))
			run.forEach(([x, y], i) => (i ? ctx.lineTo(cx + x * E, cy - y * E) : ctx.moveTo(cx + x * E, cy - y * E)));
	};
	const drawGlobe = () => {
		const halo = ctx.createRadialGradient(cx, cy, E * 0.9, cx, cy, E * 1.22);
		halo.addColorStop(0, `rgba(${c.halo},.5)`);
		halo.addColorStop(1, `rgba(${c.halo},0)`);
		dot(cx, cy, E * 1.22);
		ctx.fillStyle = halo;
		ctx.fill();
		const sea = ctx.createRadialGradient(cx - E * 0.38, cy - E * 0.42, E * 0.05, cx, cy, E);
		sea.addColorStop(0, c.sea0);
		sea.addColorStop(1, c.sea1);
		dot(cx, cy, E);
		ctx.fillStyle = sea;
		ctx.fill();
		const circle = (from, to, point) =>
			surface(Array.from({ length: (to - from) / 5 + 1 }, (_, i) => point(from + i * 5)));
		ctx.beginPath();
		for (const latitude of [-60, -30, 30, 60]) circle(-180, 180, (n) => [n, latitude]);
		for (let longitude = -180; longitude < 180; longitude += 30) circle(-90, 90, (n) => [longitude, n]);
		stroke(rgba(0.24), 0.6 * unit);
		ctx.beginPath();
		circle(-180, 180, (n) => [n, 0]);
		stroke(rgba(0.7), unit);
		ctx.beginPath();
		for (const coast of land) surface(coast);
		ctx.globalAlpha = 0.2;
		stroke(c.land, 3.2 * unit);
		ctx.globalAlpha = 1;
		stroke(c.land, 0.95 * unit);
		dot(cx, cy, E);
		stroke(rgba(0.75), unit);
	};
	const drawObserver = () => {
		const [x, y, depth] = at(observer, E),
			front = depth >= 0;
		ctx.globalAlpha = front ? 1 : 0.35; // a faint outline marks an observer on the far side
		dot(x, y, 5.5 * unit);
		stroke(c.gold, 1.2 * unit);
		if (front) {
			glow(c.gold, 12 * unit);
			dot(x, y, 2.8 * unit);
			ctx.fillStyle = c.gold;
			ctx.fill();
			noGlow();
		}
		ctx.globalAlpha = 1;
	};

	drawRing(false);
	drawPlanets(false);
	drawRay(false);
	drawAxis(false);
	drawGlobe();
	drawAxis(true);
	drawObserver();
	drawRing(true);
	drawRay(true);
	drawPlanets(true);
	ctx.restore();

	return function hit(x, y) {
		const overGlobe = Math.hypot(x - cx, y - cy) < E;
		let found = -1,
			nearest = Infinity;
		for (const p of bodies) {
			if (p.depth < 0 && overGlobe) continue;
			const distance = Math.hypot(x - p.x, y - p.y);
			// Bodies run back to front, so an exact tie goes to the one in front.
			if (distance <= Math.max(22, p.r) && distance <= nearest) {
				nearest = distance;
				found = p.index;
			}
		}
		return found;
	};
}
