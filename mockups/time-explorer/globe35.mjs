// globe35.mjs
// Frames: local = [east, north, up] at the site, so the site is always [0, 0, 1].
// View = [right, up, toward viewer]. Roll is the azimuth faced; tilt is camera elevation.
const RAD = Math.PI / 180;
const SUN_DISTANCE = 1.2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ink = (rgb, alpha) => `rgba(${rgb},${alpha})`;
const sweep = (from, to, step, fn) =>
	Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => fn(from + i * step));

const DARK = {
	sky: ['#14264a', '#070e20'],
	sea: ['#2b5688', '#0e2143'],
	night: '3,7,20',
	nightAlpha: 0.24,
	gold: '247,201,106',
	land: '241,222,174',
	line: '150,180,224',
	badge: '#0c1730',
	core: '#fffaf0'
};
const LIGHT = {
	sky: ['#fffdf6', '#f0e6d2'],
	sea: ['#fbf3df', '#d9c49b'],
	night: '62,48,40',
	nightAlpha: 0.15,
	gold: '166,106,28',
	land: '98,64,24',
	line: '132,100,56',
	badge: '#fffaf0',
	core: '#fffdf8'
};

export const skyVector = (az, alt) => [
	Math.cos(alt * RAD) * Math.sin(az * RAD),
	Math.cos(alt * RAD) * Math.cos(az * RAD),
	Math.sin(alt * RAD)
];

export function earthVector(lng, lat, siteLng, siteLat) {
	const d = (lng - siteLng) * RAD,
		a = lat * RAD,
		b = siteLat * RAD;
	return [
		Math.cos(a) * Math.sin(d),
		Math.cos(b) * Math.sin(a) - Math.sin(b) * Math.cos(a) * Math.cos(d),
		Math.sin(b) * Math.sin(a) + Math.cos(b) * Math.cos(a) * Math.cos(d)
	];
}

export function viewer(roll, tilt) {
	const r = roll * RAD,
		t = clamp(tilt, 15, 80) * RAD;
	const cr = Math.cos(r),
		sr = Math.sin(r),
		ct = Math.cos(t),
		st = Math.sin(t);
	return ([e, n, u]) => {
		const away = e * sr + n * cr;
		return [e * cr - n * sr, u * ct + away * st, u * st - away * ct];
	};
}

// Center of the terminator arc closest to the site, plus the tangent along the terminator.
export function nearestTerminator(sun) {
	const [e, n, u] = sun;
	const length = Math.hypot(e, n);
	const near = length < 1e-6 ? [1, 0, 0] : [(-u * e) / length, (-u * n) / length, length];
	const along = [n * near[2] - u * near[1], u * near[0] - e * near[2], e * near[1] - n * near[0]];
	return { near, along };
}

// Night side of the visible disc. Lift turns the light toward the viewer for soft layers.
export function nightOutline([x, y, z], lift = 0) {
	const a = Math.atan2(y, x),
		b = Math.asin(clamp(z, -1, 1)) + lift * RAD;
	if (b >= Math.PI / 2) return [];
	const edge = sweep(0, 180, 4, (deg) => {
		const c = Math.cos(deg * RAD),
			s = Math.sin(deg * RAD) * Math.sin(b);
		return [-Math.sin(a) * c - Math.cos(a) * s, Math.cos(a) * c - Math.sin(a) * s];
	});
	const limb = sweep(270, 90, -4, (deg) => [Math.cos(a + deg * RAD), Math.sin(a + deg * RAD)]);
	return edge.concat(limb);
}

// Adds a surface polyline to the current path, cut exactly at the limb.
function trace(ctx, points, place) {
	let prev = null;
	for (const p of points) {
		const show = p[2] >= 0;
		if (prev && show !== prev[2] >= 0) {
			const k = prev[2] / (prev[2] - p[2]);
			const x = prev[0] + (p[0] - prev[0]) * k,
				y = prev[1] + (p[1] - prev[1]) * k;
			const length = Math.hypot(x, y) || 1;
			ctx[show ? 'moveTo' : 'lineTo'](...place([x / length, y / length]));
		} else if (show && !prev) ctx.moveTo(...place(p));
		if (show && prev) ctx.lineTo(...place(p));
		prev = p;
	}
}

function stroke(ctx, color, width, draw, { alpha = 1, glow = 0, dash = [] } = {}) {
	ctx.save();
	Object.assign(ctx, {
		globalAlpha: alpha,
		strokeStyle: color,
		lineWidth: width,
		shadowColor: color,
		shadowBlur: glow
	});
	ctx.setLineDash(dash);
	ctx.beginPath();
	draw();
	ctx.stroke();
	ctx.restore();
}

function disc(ctx, x, y, r, fill, alpha = 1) {
	ctx.save();
	ctx.globalAlpha = alpha;
	ctx.fillStyle = fill;
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function halo(ctx, x, y, r, rgb, alpha) {
	const g = ctx.createRadialGradient(x, y, 0, x, y, r);
	g.addColorStop(0, ink(rgb, alpha));
	g.addColorStop(0.4, ink(rgb, alpha * 0.35));
	g.addColorStop(1, ink(rgb, 0));
	disc(ctx, x, y, r, g);
}

const segment = (ctx, a, b) => () => {
	ctx.moveTo(a[0], a[1]);
	ctx.lineTo(b[0], b[1]);
};

function drawGlobe(ctx, { x, y, r, theme, toView, place, sun, land, lat, lng }) {
	const sunView = toView(sun);
	halo(ctx, x, y, r * 1.18, theme.line, 0.4);
	const sea = ctx.createRadialGradient(x + sunView[0] * r * 0.5, y - sunView[1] * r * 0.5, r * 0.05, x, y, r * 1.15);
	sea.addColorStop(0, theme.sea[0]);
	sea.addColorStop(1, theme.sea[1]);
	disc(ctx, x, y, r, sea);
	const earth = (lo, la) => toView(earthVector(lo, la, lng, lat));
	stroke(ctx, ink(theme.line, 0.3), 0.7, () => {
		for (let lo = -180; lo < 180; lo += 30)
			trace(
				ctx,
				sweep(-90, 90, 5, (la) => earth(lo, la)),
				place
			);
		for (let la = -60; la <= 60; la += 30)
			trace(
				ctx,
				sweep(-180, 180, 5, (lo) => earth(lo, la)),
				place
			);
	});
	for (const lift of [0, 6, 12, 18]) {
		const outline = nightOutline(sunView, lift);
		if (!outline.length) continue;
		ctx.fillStyle = ink(theme.night, theme.nightAlpha);
		ctx.beginPath();
		outline.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...place(p)));
		ctx.closePath();
		ctx.fill();
	}
	stroke(ctx, ink(theme.land, 0.85), clamp(r / 130, 0.8, 1.5), () => {
		for (const line of land)
			trace(
				ctx,
				line.map(([lo, la]) => earth(lo, la)),
				place
			);
	});
	const { near, along } = nearestTerminator(sun);
	const terminator = (from, to) => () =>
		trace(
			ctx,
			sweep(from, to, 3, (deg) => {
				const c = Math.cos(deg * RAD),
					s = Math.sin(deg * RAD);
				return toView(near.map((v, i) => v * c + along[i] * s));
			}),
			place
		);
	stroke(ctx, ink(theme.gold, 0.22), 7, terminator(-180, 180));
	stroke(ctx, ink(theme.gold, 0.85), 1.4, terminator(-180, 180), { glow: 10 });
	stroke(ctx, ink(theme.line, 0.65), 1, () => ctx.arc(x, y, r, 0, Math.PI * 2));
	return { near, terminator };
}

function drawSite(ctx, [x, y], flat, theme) {
	halo(ctx, x, y, 20, theme.gold, 0.7);
	stroke(ctx, ink(theme.gold, 1), 1.5, () => ctx.ellipse(x, y, 9, 9 * flat, 0, 0, Math.PI * 2));
	disc(ctx, x, y, 4.5, ink(theme.gold, 1));
	disc(ctx, x, y, 2, theme.core);
}

function drawBadge(ctx, b, theme, active, alpha) {
	const glyph = b.glyph.length === 1 ? `${b.glyph}\uFE0E` : b.glyph;
	ctx.save();
	Object.assign(ctx, { shadowColor: b.color, shadowBlur: active ? 16 : b.up ? 7 : 0 });
	disc(ctx, b.x, b.y, b.r, theme.badge, alpha);
	ctx.restore();
	const ring = () => ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
	stroke(ctx, b.color, active ? 2.5 : 1.3, ring, { alpha, dash: b.up ? [] : [2, 3] });
	ctx.save();
	Object.assign(ctx, {
		globalAlpha: alpha,
		fillStyle: b.color,
		textAlign: 'center',
		textBaseline: 'middle',
		font: `${Math.round(b.r * 1.3)}px "Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2",serif`
	});
	ctx.fillText(glyph, b.x, b.y + 0.5);
	ctx.restore();
}

// Separates close planets while keeping every badge inside the canvas.
function spread(badges, w, h) {
	for (let pass = 0; pass < 80; pass++) {
		for (let i = 0; i < badges.length; i++)
			for (let j = i + 1; j < badges.length; j++) {
				const a = badges[i],
					b = badges[j],
					need = a.r + b.r + 3;
				let dx = b.x - a.x,
					dy = b.y - a.y,
					d = Math.hypot(dx, dy);
				if (d >= need) continue;
				if (d < 0.01) [dx, dy, d] = [Math.cos(i + j * 2.4), Math.sin(i + j * 2.4), 1];
				const push = (need - Math.hypot(b.x - a.x, b.y - a.y)) / 2 / d;
				a.x -= dx * push;
				a.y -= dy * push;
				b.x += dx * push;
				b.y += dy * push;
			}
		for (const b of badges) {
			b.x = clamp(b.x, b.r + 3, w - b.r - 3);
			b.y = clamp(b.y, b.r + 3, h - b.r - 3);
		}
	}
}

function skyScene(ctx, w, h, o) {
	const { theme, toView, planets, selected, hover, sun } = o;
	const t = clamp(o.tilt, 15, 80) * RAD,
		flat = Math.sin(t);
	const size = clamp(Math.min(w, h) * 0.034, 10, 17),
		pad = size * 2 + 6;
	const dome = Math.min(w / 2 - pad, (h - pad * 2) / 2.45),
		r = dome * 0.74;
	const total = dome * (1 + Math.max(0.74 * (1 + Math.cos(t)), flat));
	const site = [w / 2, (h - total) / 2 + dome],
		y = site[1] + r * Math.cos(t);
	const place = (p) => [w / 2 + p[0] * r, y - p[1] * r];
	const sky = (v) => {
		const p = toView(v);
		return [site[0] + p[0] * dome, site[1] - p[1] * dome];
	};
	const path = (points) => () => points.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...sky(p)));
	drawGlobe(ctx, { ...o, x: w / 2, y, r, place });

	const day = clamp((Math.asin(clamp(sun[2], -1, 1)) / RAD + 6) / 12, 0, 1);
	const horizon = () => ctx.ellipse(site[0], site[1], dome, dome * flat, 0, 0, Math.PI * 2);
	const plane = ctx.createRadialGradient(...site, 0, ...site, dome);
	plane.addColorStop(0, ink(theme.gold, 0.12 + day * 0.14));
	plane.addColorStop(1, ink(theme.gold, 0.05));
	ctx.fillStyle = plane;
	ctx.beginPath();
	horizon();
	ctx.fill();
	const air = ctx.createRadialGradient(...site, dome * 0.3, ...site, dome);
	air.addColorStop(0, ink(theme.line, 0));
	air.addColorStop(1, ink(theme.line, 0.18));
	ctx.fillStyle = air;
	ctx.beginPath();
	ctx.arc(site[0], site[1], dome, Math.PI, Math.PI * 2);
	ctx.ellipse(site[0], site[1], dome, dome * flat, 0, 0, Math.PI);
	ctx.fill();
	stroke(ctx, ink(theme.line, 0.5), 1, () => ctx.arc(...site, dome, Math.PI, Math.PI * 2));
	for (const alt of [30, 60])
		stroke(ctx, ink(theme.line, 0.24), 0.8, path(sweep(0, 360, 6, (az) => skyVector(az, alt))));
	for (const az of [0, 90])
		stroke(ctx, ink(theme.line, 0.24), 0.8, path(sweep(0, 180, 6, (alt) => skyVector(az, alt))));
	stroke(ctx, ink(theme.gold, 0.25), 7, horizon);
	stroke(ctx, ink(theme.gold, 0.95), 1.8, horizon, { glow: 14 });
	for (let az = 0; az < 360; az += 30) {
		const v = skyVector(az, 0),
			inner = az % 90 ? 0.97 : 0.92;
		stroke(ctx, ink(theme.gold, 0.8), az % 90 ? 1 : 2, path([v, v.map((c) => c * inner)]));
	}
	// A wordless north pointer keeps the canvas independent of the page language.
	ctx.fillStyle = ink(theme.gold, 1);
	ctx.beginPath();
	path([
		[0, 0.99, 0],
		[-0.04, 0.89, 0],
		[0.04, 0.89, 0]
	])();
	ctx.closePath();
	ctx.fill();

	const badges = planets.flatMap((p, index) => {
		if (!Number.isFinite(p.az) || !Number.isFinite(p.alt)) return [];
		const up = p.alt >= 0,
			vector = skyVector(p.az, p.alt),
			anchor = sky(vector);
		const dx = anchor[0] - site[0],
			dy = anchor[1] - site[1],
			d = Math.hypot(dx, dy);
		const out = up ? size * 1.7 : 0;
		const x = anchor[0] + (d > 1 ? dx / d : 0) * out;
		const by = anchor[1] + (d > 1 ? dy / d : -1) * out;
		return [{ ...p, index, up, vector, anchor, x, y: by, r: up ? size : size * 0.75 }];
	});
	spread(badges, w, h);
	const isActive = (b) => b.index === selected || b.index === hover;
	const focused = badges.some(isActive);
	const ordered = [...badges].sort((a, b) => a.up - b.up || isActive(a) - isActive(b));
	for (const b of ordered) {
		const active = isActive(b);
		const leader = segment(ctx, b.anchor, [b.x, b.y]);
		if (!b.up) {
			stroke(ctx, b.color, 0.8, leader, { alpha: 0.25 });
			continue;
		}
		const alpha = active ? 1 : focused ? 0.45 : 0.75;
		const ray = segment(ctx, site, b.anchor);
		stroke(ctx, b.color, active ? 8 : 5, ray, { alpha: alpha * 0.2 });
		stroke(ctx, b.color, active ? 2.4 : 1.3, ray, { alpha, glow: active ? 14 : 7 });
		if (active) {
			const foot = [b.vector[0], b.vector[1], 0];
			stroke(ctx, b.color, 1, path([b.vector, foot, [0, 0, 0]]), { alpha: 0.6, dash: [3, 4] });
		}
		stroke(ctx, b.color, 1, leader, { alpha });
		disc(ctx, ...b.anchor, active ? 4 : 2.8, b.color);
	}
	drawSite(ctx, site, flat, theme);
	for (const b of ordered) {
		const active = isActive(b);
		drawBadge(ctx, b, theme, active, b.up ? 1 : active ? 0.8 : 0.4);
	}
	return badges;
}

function lightScene(ctx, w, h, o) {
	const { theme, toView, sun, planets, selected, hover } = o;
	const m = Math.min(w, h),
		size = clamp(m * 0.045, 12, 22);
	const r = (m / 2 - size - 6) / SUN_DISTANCE,
		x = w / 2,
		y = h / 2;
	const place = (p) => [x + p[0] * r, y - p[1] * r];
	const s = toView(sun),
		up = [0, 0, 1],
		siteView = toView(up),
		site = place(siteView);
	const at = place(s.map((v) => v * SUN_DISTANCE));
	const active = selected === 0 || hover === 0;
	const hidden = s[2] < 0 && Math.hypot(s[0], s[1]) * SUN_DISTANCE < 1;
	const badge = {
		...planets[0],
		index: 0,
		up: !hidden,
		anchor: at,
		x: at[0],
		y: at[1],
		r: size
	};
	const drawSun = () => {
		halo(ctx, ...at, size * 4, theme.gold, active ? 1 : 0.8);
		disc(ctx, ...at, size * 1.15, ink(theme.gold, 1));
		drawBadge(ctx, badge, theme, active, 1);
	};
	if (s[2] < 0) drawSun();
	const { near, terminator } = drawGlobe(ctx, { ...o, x, y, r, place });

	// Every beam is parallel to the Sun direction. The Earth hides parts behind its disc.
	const beam = (offset, from, to, color, width, options) => {
		const points = sweep(0, 40, 1, (i) => offset.map((v, k) => v + s[k] * (from + ((to - from) * i) / 40)));
		stroke(
			ctx,
			color,
			width,
			() => {
				let open = false;
				for (const p of points) {
					const show = p[2] >= 0 || Math.hypot(p[0], p[1]) >= 1;
					if (show) ctx[open ? 'lineTo' : 'moveTo'](...place(p));
					open = show;
				}
			},
			options
		);
	};
	const a = Math.atan2(s[1], s[0]),
		rho = Math.hypot(s[0], s[1]);
	const across = [-Math.sin(a), Math.cos(a), 0];
	const over = [-s[2] * Math.cos(a), -s[2] * Math.sin(a), rho];
	const grid = [
		[0, 0],
		[-0.9, 0],
		[-0.6, 0],
		[-0.3, 0],
		[0.3, 0],
		[0.6, 0],
		[0.9, 0],
		[-0.4, 0.6],
		[0.4, 0.6],
		[-0.4, -0.6],
		[0.4, -0.6]
	];
	for (const [p, q] of grid) {
		const offset = across.map((v, i) => v * p + over[i] * q);
		const surface = Math.sqrt(1 - p * p - q * q),
			end = place(offset.map((v, i) => v + s[i] * surface));
		beam(offset, 1.55, surface, ink(theme.gold, 0.4), 1.1);
		if (offset[2] + s[2] * surface >= 0) disc(ctx, ...end, 1.8, ink(theme.gold, 0.7));
	}
	stroke(ctx, ink(theme.gold, 0.3), 11, terminator(-36, 36));
	stroke(ctx, ink(theme.gold, 1), 3.2, terminator(-36, 36), { glow: 18 });
	const nearView = toView(near);
	if (nearView[2] >= 0) disc(ctx, ...place(nearView), 3.2, theme.core);

	const height = sun[2],
		offset = siteView.map((v, i) => v - s[i] * height);
	const lit = Math.abs(height);
	beam(offset, SUN_DISTANCE, lit, ink(theme.gold, 0.25), 7);
	beam(offset, SUN_DISTANCE, lit, ink(theme.gold, 1), 2.2, { glow: 12 });
	// At night the Earth blocks the beam: dashes show the path through the planet.
	if (height < 0) {
		const entry = place(offset.map((v, i) => v + s[i] * lit));
		stroke(ctx, ink(theme.gold, 0.45), 1.2, segment(ctx, entry, site), { dash: [3, 5] });
	}
	if (s[2] >= 0) drawSun();
	else if (hidden) drawBadge(ctx, badge, theme, active, active ? 0.8 : 0.45);
	drawSite(ctx, site, siteView[2], theme);
	return [badge];
}

export function globe35(canvas, options) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w > 0 && h > 0)) return () => -1;
	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const bw = Math.round(w * dpr),
		bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.clearRect(0, 0, w, h);
	const theme = options.dark ? DARK : LIGHT;
	const back = ctx.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, Math.max(w, h) * 0.75);
	back.addColorStop(0, theme.sky[0]);
	back.addColorStop(1, theme.sky[1]);
	ctx.fillStyle = back;
	ctx.fillRect(0, 0, w, h);
	ctx.lineCap = ctx.lineJoin = 'round';

	const { planets, roll, tilt } = options;
	const scene = {
		...options,
		theme,
		land: options.land ?? [],
		toView: viewer(roll, tilt),
		sun: skyVector(planets[0].az, planets[0].alt)
	};
	const badges = (options.light ? lightScene : skyScene)(ctx, w, h, scene);

	return (x, y) => {
		let best = -1,
			distance = Infinity;
		for (const b of badges) {
			const d = Math.hypot(x - b.x, y - b.y);
			if (d <= (b.up ? Math.max(b.r + 4, 22) : b.r + 4) && d < distance) [best, distance] = [b.index, d];
		}
		if (best >= 0) return best;
		for (const b of badges) {
			const d = Math.hypot(x - b.anchor[0], y - b.anchor[1]);
			if (b.up && d <= 9 && d < distance) [best, distance] = [b.index, d];
		}
		return best;
	};
}
