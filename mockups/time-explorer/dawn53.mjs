// dawn53.mjs
// Orthographic horizon scene. Sky points are {alt, az} in degrees, az from north clockwise.
// Scene axes after roll: x right, y up on screen, z towards the viewer (unit sphere).

const D = Math.PI / 180;
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const valid = (p) => !!p && Number.isFinite(p.alt) && Number.isFinite(p.az);
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1).toFixed(3)})`;

const DARK = {
	sky: [
		[19, 29, 62],
		[7, 11, 29]
	],
	disk: [
		[44, 60, 106],
		[13, 20, 46]
	],
	slab: [
		[92, 76, 48],
		[22, 25, 48]
	],
	dome: [122, 156, 232],
	gold: [231, 194, 116],
	text: [246, 233, 204],
	star: [232, 240, 255],
	dawn: [255, 82, 66],
	plume: [182, 200, 255],
	best: [232, 186, 92],
	dust: [
		[255, 255, 255],
		[255, 255, 255]
	],
	pink: [255, 142, 190],
	sun: [255, 205, 92],
	pill: [10, 16, 38]
};

const LIGHT = {
	sky: [
		[255, 252, 243],
		[240, 230, 209]
	],
	disk: [
		[255, 250, 236],
		[224, 207, 174]
	],
	slab: [
		[186, 148, 92],
		[146, 110, 62]
	],
	dome: [168, 136, 88],
	gold: [146, 103, 45],
	text: [74, 52, 26],
	star: [86, 64, 38],
	dawn: [204, 52, 40],
	plume: [150, 122, 104],
	best: [196, 142, 44],
	dust: [
		[255, 255, 255],
		[122, 88, 52]
	],
	pink: [198, 62, 122],
	sun: [222, 150, 28],
	pill: [255, 251, 240]
};

function toVec(p) {
	const c = Math.cos(p.alt * D);
	return [c * Math.sin(p.az * D), c * Math.cos(p.az * D), Math.sin(p.alt * D)];
}

function projectVec(v, roll, tilt) {
	const cr = Math.cos(roll * D);
	const sr = Math.sin(roll * D);
	const ct = Math.cos(tilt * D);
	const st = Math.sin(tilt * D);
	const north = v[1] * cr + v[0] * sr;
	return {
		x: v[0] * cr - v[1] * sr,
		y: v[2] * ct + north * st,
		z: v[2] * st - north * ct
	};
}

/** Unit-sphere projection: x right, y up, z towards the viewer. */
export function project53(alt, az, roll = 0, tilt = 25) {
	return projectVec(toVec({ alt, az }), roll, tilt);
}

/** Centre and radius of the scene in CSS pixels. */
export function frame53(w, h, { roll = 0, tilt = 25, sun = null } = {}) {
	const padX = clamp(w * 0.07, 22, 52);
	const padTop = 24;
	const padBottom = 28;
	let down = Math.sin(Math.min(90, tilt + 20) * D);
	if (valid(sun) && sun.alt < 0) {
		down = Math.max(down, -project53(sun.alt, sun.az, roll, tilt).y);
	}
	const room = Math.max(40, h - padTop - padBottom);
	const R = Math.max(20, Math.min(w / 2 - padX, room / (1 + down)));
	return { cx: w / 2, cy: padTop + (room - R * (1 + down)) / 2 + R, R };
}

function randomizer(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function normalize(v) {
	const l = Math.hypot(v[0], v[1], v[2]);
	return l > 1e-9 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 0, 0];
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Slide a point that dips below the horizon back onto the rim. */
function lift(v) {
	return v[2] >= 0 ? v : normalize([v[0], v[1], 0]);
}

/** First continuous stretch above the horizon, with exact horizon crossings. */
function aboveRun(points) {
	const vs = points.filter(valid).map(toVec);
	const run = [];
	for (let i = 0; i < vs.length; i++) {
		const v = vs[i];
		const prev = vs[i - 1];
		if (v[2] >= 0) {
			if (!run.length && prev) run.push(normalize(mix(prev, v, prev[2] / (prev[2] - v[2]))));
			run.push(v);
		} else if (run.length) {
			run.push(normalize(mix(prev, v, prev[2] / (prev[2] - v[2]))));
			break;
		}
	}
	return run;
}

/** Unit vectors across the path, one for each point. */
function sidesOf(run) {
	let last = [0, 0, 0];
	return run.map((v, i) => {
		const a = run[Math.max(0, i - 1)];
		const b = run[Math.min(run.length - 1, i + 1)];
		const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
		const side = normalize([v[1] * t[2] - v[2] * t[1], v[2] * t[0] - v[0] * t[2], v[0] * t[1] - v[1] * t[0]]);
		if (side[0] || side[1] || side[2]) last = side;
		return last;
	});
}

const halfWidth = (t) => (0.7 + 12.3 * Math.pow(1 - t, 1.15)) * D;

function offset(v, side, angle) {
	const c = Math.cos(angle);
	const s = Math.sin(angle);
	return lift(normalize([v[0] * c + side[0] * s, v[1] * c + side[1] * s, v[2] * c + side[2] * s]));
}

export function dawn53(canvas, options = {}) {
	const { dark = true, sun = null, source = null, hover = -1 } = options;
	const stars = options.stars ?? [];
	const planets = options.planets ?? [];
	const trail = options.trail ?? [];
	const cone = options.cone ?? [];
	const best = options.best ?? [];
	const compass = options.compass ?? ['N', 'E', 'S', 'W'];
	const roll = num(options.roll, 0);
	const tilt = clamp(num(options.tilt, 25), 15, 80);
	const ctx = canvas.getContext('2d');
	if (!ctx) return () => -1;

	const box = canvas.getBoundingClientRect?.();
	const w = canvas.clientWidth || box?.width || 320;
	const h = canvas.clientHeight || box?.height || 320;
	const dpr = clamp(num(globalThis.devicePixelRatio, 1), 1, 3);
	const bw = Math.round(w * dpr);
	const bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.clearRect(0, 0, w, h);

	const pal = dark ? DARK : LIGHT;
	const { cx, cy, R } = frame53(w, h, { roll, tilt, sun });
	const ry = R * Math.sin(tilt * D);
	const slab = R * 0.045 * Math.cos(tilt * D);
	const unit = clamp(R / 230, 0.72, 1.35);
	const font = (px, weight = 500) => `${weight} ${px}px system-ui, sans-serif`;

	const at = (v) => {
		const p = projectVec(v, roll, tilt);
		return { x: cx + p.x * R, y: cy - p.y * R, z: p.z };
	};
	const sky = (p) => at(toVec(p));

	function trace(points, close = false) {
		ctx.beginPath();
		points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
		if (close) ctx.closePath();
	}
	function line(points, color, width, dash = []) {
		if (points.length < 2) return;
		trace(points);
		ctx.setLineDash(dash);
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
		ctx.setLineDash([]);
	}
	function dot(x, y, r, color) {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		ctx.fillStyle = color;
		ctx.fill();
	}
	function glow(x, y, r, color, alpha) {
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, rgba(color, alpha));
		g.addColorStop(0.35, rgba(color, alpha * 0.38));
		g.addColorStop(1, rgba(color, 0));
		dot(x, y, r, g);
	}
	function ring(alt, from = 0, to = 360, step = 4) {
		const points = [];
		const n = Math.max(1, Math.ceil((to - from) / step));
		for (let i = 0; i <= n; i++) points.push(sky({ alt, az: from + ((to - from) * i) / n }));
		return points;
	}
	function pill(text, x, y, color, side = 1) {
		ctx.font = font(12, 600);
		ctx.textAlign = 'left';
		ctx.textBaseline = 'middle';
		const tw = Math.min(ctx.measureText(text).width, w - 24);
		const left = clamp(side > 0 ? x + 12 : x - tw - 28, 4, Math.max(4, w - tw - 20));
		const top = clamp(y - 28, 4, Math.max(4, h - 28));
		ctx.beginPath();
		if (ctx.roundRect) ctx.roundRect(left, top, tw + 16, 24, 7);
		else ctx.rect(left, top, tw + 16, 24);
		ctx.fillStyle = rgba(pal.pill, 0.92);
		ctx.fill();
		ctx.strokeStyle = rgba(color, 0.65);
		ctx.lineWidth = 1;
		ctx.stroke();
		ctx.fillStyle = rgba(pal.text, 1);
		ctx.fillText(text, left + 8, top + 12.5, tw);
	}

	function drawBackground() {
		const g = ctx.createRadialGradient(cx, cy - R * 0.3, R * 0.1, cx, cy, Math.max(w, h) * 0.8);
		g.addColorStop(0, rgba(pal.sky[0], 1));
		g.addColorStop(1, rgba(pal.sky[1], 1));
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
	}

	function drawSun(alpha) {
		const p = sky(sun);
		glow(p.x, p.y, 25 * unit, pal.sun, 0.65 * alpha);
		dot(p.x, p.y, 4.2 * unit, rgba(pal.sun, alpha));
		ctx.beginPath();
		ctx.arc(p.x, p.y, 7.2 * unit, 0, TAU);
		ctx.strokeStyle = rgba(pal.sun, 0.6 * alpha);
		ctx.lineWidth = 0.9;
		ctx.stroke();
	}

	function drawDisk() {
		// The slab's front edge gives the disk its weight.
		const edge = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
		edge.addColorStop(0, rgba(pal.slab[1], 0.95));
		edge.addColorStop(0.42, rgba(pal.slab[0], 0.95));
		edge.addColorStop(1, rgba(pal.slab[1], 0.95));
		ctx.beginPath();
		ctx.ellipse(cx, cy, R, ry, 0, 0, Math.PI);
		ctx.ellipse(cx, cy + slab, R, ry, 0, Math.PI, 0, true);
		ctx.closePath();
		ctx.fillStyle = edge;
		ctx.fill();

		const top = ctx.createRadialGradient(cx - R * 0.2, cy - ry * 0.3, 0, cx, cy, R * 1.05);
		top.addColorStop(0, rgba(pal.disk[0], 0.86));
		top.addColorStop(1, rgba(pal.disk[1], 0.9));
		ctx.beginPath();
		ctx.ellipse(cx, cy, R, ry, 0, 0, TAU);
		ctx.fillStyle = top;
		ctx.fill();

		for (const k of [0.25, 0.5, 0.75]) {
			ctx.beginPath();
			ctx.ellipse(cx, cy, R * k, ry * k, 0, 0, TAU);
			ctx.strokeStyle = rgba(pal.gold, 0.17);
			ctx.lineWidth = 0.7;
			ctx.stroke();
		}
		for (let az = 0; az < 360; az += 10) {
			const p = sky({ alt: 0, az });
			const dx = p.x - cx;
			const dy = p.y - cy;
			const major = az % 90 === 0;
			const medium = az % 30 === 0;
			if (medium) {
				const start = { x: cx + dx * 0.06, y: cy + dy * 0.06 };
				line([start, p], rgba(pal.gold, major ? 0.32 : 0.12), major ? 0.9 : 0.6);
			}
			const inner = major ? 0.91 : medium ? 0.94 : 0.965;
			const mark = { x: cx + dx * inner, y: cy + dy * inner };
			line([mark, p], rgba(pal.gold, major ? 1 : 0.6), major ? 2 : 0.9);
		}
		for (const [width, alpha] of [
			[5, 0.12],
			[1.5, 0.95]
		]) {
			ctx.beginPath();
			ctx.ellipse(cx, cy, R, ry, 0, 0, TAU);
			ctx.strokeStyle = rgba(pal.gold, alpha);
			ctx.lineWidth = width;
			ctx.stroke();
		}
		dot(cx, cy, 2.2 * unit, rgba(pal.gold, 0.9));
	}

	function drawDome() {
		ctx.beginPath();
		ctx.arc(cx, cy, R, Math.PI, TAU);
		ctx.ellipse(cx, cy, R, ry, 0, 0, Math.PI);
		ctx.closePath();
		const g = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, R);
		g.addColorStop(0, rgba(pal.dome, 0));
		g.addColorStop(0.72, rgba(pal.dome, 0.05));
		g.addColorStop(1, rgba(pal.dome, dark ? 0.24 : 0.2));
		ctx.fillStyle = g;
		ctx.fill();
		for (const alt of [30, 60]) line(ring(alt), rgba(pal.dome, 0.2), 0.7);
		for (let az = 0; az < 360; az += 45) {
			const meridian = [];
			for (let alt = 0; alt <= 90; alt += 5) meridian.push(sky({ alt, az }));
			line(meridian, rgba(pal.dome, 0.13), 0.7);
		}
		for (const [width, alpha] of [
			[6, 0.08],
			[1, 0.55]
		]) {
			ctx.beginPath();
			ctx.arc(cx, cy, R, Math.PI, TAU);
			ctx.strokeStyle = rgba(pal.dome, alpha);
			ctx.lineWidth = width;
			ctx.stroke();
		}
	}

	function drawCompass() {
		ctx.font = font(clamp(14 * unit, 11, 17), 700);
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		compass.slice(0, 4).forEach((label, i) => {
			const p = project53(0, i * 90, roll, tilt);
			const n = Math.cos((i * 90 - roll) * D);
			const x = cx + p.x * (R + 13);
			const y = cy - p.y * R - n * 13 + (n < 0 ? slab * -n : 0);
			ctx.fillStyle = rgba(pal.gold, 1);
			ctx.fillText(label, x, y);
		});
	}

	function drawPlume(points, color, strength, main) {
		const run = aboveRun(points);
		if (run.length < 2) return;
		const sides = sidesOf(run);
		const last = run.length - 1;
		const center = run.map(at);
		const a = center[0];
		const b = center[last];
		const fade = (tone, alpha) => {
			// A zero-length gradient paints nothing, so an end-on plume gets a flat tone.
			if (Math.hypot(b.x - a.x, b.y - a.y) < 2) return rgba(tone, alpha * 0.4);
			const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
			for (const [stop, k] of [
				[0, 1],
				[0.3, 0.68],
				[0.68, 0.26],
				[1, 0]
			]) {
				g.addColorStop(stop, rgba(tone, alpha * k));
			}
			return g;
		};
		ctx.save();
		if (dark) ctx.globalCompositeOperation = 'lighter';
		for (const k of [1, 0.82, 0.64, 0.47, 0.3, 0.15]) {
			const left = run.map((v, i) => at(offset(v, sides[i], halfWidth(i / last) * k)));
			const right = run.map((v, i) => at(offset(v, sides[i], -halfWidth(i / last) * k)));
			trace([...left, ...right.reverse()], true);
			ctx.fillStyle = fade(color, strength);
			ctx.fill();
		}
		ctx.restore();
		if (!main) {
			line(center, fade(color, 0.7), 1.1, [4, 5]);
			return;
		}
		const random = randomizer(5303);
		const count = Math.round(clamp(w * 0.55, 160, 440));
		for (let j = 0; j < count; j++) {
			const t = Math.pow(random(), 1.45);
			const across = (random() + random() + random()) / 1.5 - 1;
			const size = (0.35 + random() * 0.75) * unit;
			const i = Math.min(last - 1, Math.floor(t * last));
			const f = t * last - i;
			const v = normalize(mix(run[i], run[i + 1], f));
			const side = normalize(mix(sides[i], sides[i + 1], f));
			const p = at(offset(v, side, across * halfWidth(t)));
			dot(p.x, p.y, size, rgba(pal.dust[j % 2], 0.12 + 0.74 * (1 - t)));
		}
		line(center, fade(pal.pink, 0.26), 5 * unit);
		line(center, fade(pal.pink, 1), 1.5 * unit);
	}

	function drawDawn() {
		if (!valid(sun)) return;
		ctx.save();
		if (dark) ctx.globalCompositeOperation = 'lighter';
		for (const k of [1, 0.76, 0.52, 0.3]) {
			const span = 46 * k;
			const upper = [];
			for (let i = 0; i <= 24; i++) {
				const q = i / 12 - 1;
				const alt = 15 * k * Math.pow(Math.cos((q * Math.PI) / 2), 2);
				upper.push(sky({ alt, az: sun.az + q * span }));
			}
			const base = ring(0, sun.az - span, sun.az + span);
			trace([...upper, ...base.reverse()], true);
			ctx.fillStyle = rgba(pal.dawn, 0.11);
			ctx.fill();
		}
		ctx.restore();
		ctx.lineCap = 'round';
		for (const [span, width, alpha] of [
			[46, 2, 0.35],
			[36, 6, 0.14],
			[30, 2.4, 0.55],
			[16, 3, 0.8]
		]) {
			line(ring(0, sun.az - span, sun.az + span), rgba(pal.dawn, alpha), width * unit);
		}
		ctx.lineCap = 'butt';
	}

	function drawTrail() {
		const points = trail.filter(valid);
		for (let i = 1; i < points.length; i++) {
			const up = points[i].alt >= 0 && points[i - 1].alt >= 0;
			const alpha = (up ? 0.3 : 0.12) + (up ? 0.5 : 0.14) * (i / points.length);
			line([sky(points[i - 1]), sky(points[i])], rgba(pal.gold, alpha), up ? 1.5 : 1, up ? [] : [2, 3]);
		}
		points.forEach((point, i) => {
			if (i % 3 || point.alt < 0) return;
			const p = sky(point);
			dot(p.x, p.y, (i % 12 ? 1.2 : 2.1) * unit, rgba(pal.gold, 0.9));
		});
	}

	function drawSource() {
		if (!valid(source)) return;
		const v = toVec(source);
		const p = at(v);
		const foot = at([v[0], v[1], 0]);
		const alpha = source.alt >= 0 ? 1 : 0.45;
		line([{ x: cx, y: cy }, foot], rgba(pal.gold, 0.35 * alpha), 0.9, [3, 4]);
		line([foot, p], rgba(pal.gold, 0.22 * alpha), 5 * unit);
		line([foot, p], rgba(pal.gold, alpha), 1.4);
		ctx.beginPath();
		ctx.ellipse(foot.x, foot.y, 6 * unit, 6 * unit * Math.sin(tilt * D), 0, 0, TAU);
		ctx.strokeStyle = rgba(pal.gold, 0.85 * alpha);
		ctx.lineWidth = 1.1;
		ctx.stroke();
		glow(p.x, p.y, 34 * unit, pal.gold, 0.8 * alpha);
		for (const [dx, dy] of [
			[15, 0],
			[0, 15]
		]) {
			const from = { x: p.x - dx * unit, y: p.y - dy * unit };
			const to = { x: p.x + dx * unit, y: p.y + dy * unit };
			line([from, to], rgba(pal.gold, 0.75 * alpha), 0.9);
		}
		dot(p.x, p.y, 5.2 * unit, rgba(pal.gold, alpha));
		dot(p.x - 1.1 * unit, p.y - 1.2 * unit, 2.3 * unit, rgba([255, 255, 255], 0.95 * alpha));
		if (source.name) pill(String(source.name), p.x, p.y, pal.gold, p.x > cx ? -1 : 1);
	}

	const placed = [];
	function drawStars() {
		stars.forEach((star, index) => {
			if (!valid(star) || star.alt < 0) return;
			const p = sky(star);
			const mag = num(star.mag, 3);
			const r = clamp(2.75 - mag * 0.45, 0.6, 3.5) * unit;
			const depth = 0.78 + 0.22 * clamp((p.z + 1) / 2, 0, 1);
			const alpha = clamp(1.02 - mag * 0.11, 0.35, 1) * depth;
			if (mag < 2.2) glow(p.x, p.y, r * 5, pal.star, 0.38 * alpha);
			dot(p.x, p.y, r, rgba(pal.star, alpha));
			placed.push({ index, x: p.x, y: p.y, r });
		});
	}

	function drawPlanets() {
		for (const planet of planets) {
			if (!valid(planet) || planet.alt < 0) continue;
			const p = sky(planet);
			const color = planet.color || rgba(pal.gold, 1);
			ctx.save();
			ctx.globalAlpha = 0.18;
			dot(p.x, p.y, 8.5 * unit, color);
			ctx.globalAlpha = 1;
			dot(p.x, p.y, 3.8 * unit, color);
			ctx.restore();
			ctx.beginPath();
			ctx.arc(p.x, p.y, 3.8 * unit, 0, TAU);
			ctx.strokeStyle = rgba(pal.pill, 0.8);
			ctx.lineWidth = 0.8;
			ctx.stroke();
			if (!planet.glyph) continue;
			ctx.font = font(clamp(15 * unit, 12, 18));
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillStyle = rgba(pal.text, 0.95);
			ctx.fillText(`${planet.glyph}\uFE0E`, p.x, p.y - 14 * unit);
		}
	}

	drawBackground();
	const sunBelow = valid(sun) && sun.alt < 0;
	if (sunBelow) drawSun(1);
	if (!source) {
		line(cone.filter((p) => valid(p) && p.alt < 0).map(sky), rgba(pal.pink, 0.55), 1, [2, 4]);
	}
	drawDisk();
	if (sunBelow) drawSun(0.4); // Keeps the sun readable through the translucent disk.
	drawDome();
	drawCompass();
	if (source) {
		drawDawn();
	} else {
		drawPlume(best, pal.best, dark ? 0.105 : 0.14, false);
		drawPlume(cone, pal.plume, dark ? 0.16 : 0.18, true);
	}
	drawStars();
	if (valid(sun) && !sunBelow) drawSun(1);
	drawPlanets();
	if (source) {
		drawTrail();
		drawSource();
	}
	if (!source) {
		const tip = cone.at(-1),
			other = best.at(-1);
		if (options.coneLabel && valid(tip) && tip.alt > 0) {
			const p = sky(tip);
			pill(options.coneLabel, p.x, p.y, pal.pink, p.x > cx ? -1 : 1);
		}
		if (options.bestLabel && valid(other) && other.alt > 0) {
			const p = sky(other),
				q = valid(tip) ? sky(tip) : null;
			if (!q || Math.hypot(p.x - q.x, p.y - q.y) > 54)
				pill(options.bestLabel, p.x, p.y, pal.gold, p.x > cx ? -1 : 1);
		}
	}
	const active = placed.find((s) => s.index === hover);
	if (active) {
		ctx.beginPath();
		ctx.arc(active.x, active.y, active.r + 5, 0, TAU);
		ctx.strokeStyle = rgba(pal.gold, 1);
		ctx.lineWidth = 1.3;
		ctx.stroke();
		const name = stars[active.index].name;
		if (name && name !== source?.name) pill(String(name), active.x, active.y, pal.gold);
	}

	return function hit(x, y) {
		let found = -1;
		let nearest = Infinity;
		for (const star of placed) {
			const distance = Math.hypot(star.x - x, star.y - y);
			if (distance <= Math.max(14, star.r + 8) && distance < nearest) {
				nearest = distance;
				found = star.index;
			}
		}
		return found;
	};
}
