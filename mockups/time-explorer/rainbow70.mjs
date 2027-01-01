// rainbow70.mjs
// All angles are degrees. Sky vectors are [east, north, up].
const DEG = Math.PI / 180;
const sin = (d) => Math.sin(d * DEG);
const cos = (d) => Math.cos(d * DEG);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const HALF_FOV = Math.tan(27 * DEG); // stereographic radius of 54°, half of 108°
const FAR = -0.93; // skip geometry close to the projection's singular point
const SEGMENTS = 120;
const TONES = 24;
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const SPECTRUM = [
	[255, 58, 48],
	[255, 142, 44],
	[255, 226, 84],
	[72, 220, 120],
	[56, 196, 240],
	[74, 110, 255],
	[170, 84, 255]
];
const RING = Array.from({ length: SEGMENTS + 1 }, (_, i) => {
	const angle = (i * 360) / SEGMENTS;
	return [cos(angle), sin(angle)];
});

function random(seed) {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Spectral colour: 0 is red, 1 is violet. */
function spectrum(t, dark) {
	const at = clamp(t, 0, 1) * (SPECTRUM.length - 1);
	const i = Math.min(SPECTRUM.length - 2, Math.floor(at));
	const shade = dark ? 1 : 0.8;
	return SPECTRUM[i].map((c, k) => Math.round((c + (SPECTRUM[i + 1][k] - c) * (at - i)) * shade));
}

const rgba = (rgb, alpha) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(4)})`;

// Drops are stored relative to the antisolar axis and grouped by paint style.
const RAIN = (() => {
	const next = random(7017);
	const drops = [];
	for (let rank = 0; rank < 6000; rank++) {
		const pick = next();
		const spread = next() + next() + next() - 1.5;
		const secondary = pick >= 0.74 && pick < 0.9;
		let rho;
		let tone = TONES; // the extra tone is a neutral pale glint
		if (pick < 0.56) {
			rho = 41 + spread * 1.6;
			tone = Math.round(clamp((42 - rho) / 2, 0, 1) * (TONES - 1));
		} else if (pick < 0.74) {
			rho = 40 - 26 * next() ** 2.2;
		} else if (secondary) {
			rho = 52.5 + spread * 2.6;
			tone = Math.round(clamp((rho - 51) / 3, 0, 1) * (TONES - 1));
		} else {
			rho = 8 + 62 * next();
		}
		const phi = next() * 360;
		const level = Math.floor(next() * 3);
		drops.push({
			rank,
			secondary,
			tone,
			level,
			bucket: tone * 3 + level,
			axis: cos(rho),
			up: sin(rho) * cos(phi),
			side: sin(rho) * sin(phi),
			size: 0.55 + 1.5 * next() ** 6,
			stretch: 1.4 + next() * 1.8,
			glint: next() > 0.985
		});
	}
	return drops.sort((a, b) => a.bucket - b.bucket || a.rank - b.rank);
})();

const STARS = (() => {
	const next = random(1970);
	return Array.from({ length: 420 }, () => {
		const z = next() * 2 - 1;
		const az = next() * 360;
		const flat = Math.sqrt(1 - z * z);
		return {
			v: [flat * sin(az), flat * cos(az), z],
			size: 0.45 + next() ** 4 * 1.1,
			alpha: 0.12 + next() * 0.4
		};
	});
})();

const overlaps = (a, b, gap = 2) =>
	a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y;

/**
 * Draws the sky and returns hit(x, y): CSS pixels to an index in marks, or -1.
 * selected and hover are indices in marks. With below=false, everything under
 * the horizon is hidden, including marks, which are then not clickable.
 */
export function rainbow70(canvas, options = {}) {
	const {
		roll = 0,
		tilt = 0,
		dark = true,
		alt = 0,
		az = 0,
		marks = [],
		selected = -1,
		hover = -1,
		secondary = true,
		below = false
	} = options;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w > 0) || !(h > 0)) return () => -1;

	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const backingW = Math.round(w * dpr);
	const backingH = Math.round(h * dpr);
	if (canvas.width !== backingW) canvas.width = backingW;
	if (canvas.height !== backingH) canvas.height = backingH;
	ctx.setTransform(backingW / w, 0, 0, backingH / h, 0, 0);
	ctx.clearRect(0, 0, w, h);

	const theme = dark
		? {
				sky: ['#040817', '#0a1330', '#1a2850'],
				ground: '#03060f',
				ink: [246, 226, 174],
				accent: [240, 196, 102],
				pale: [255, 244, 214],
				gap: [0, 2, 12],
				panel: 'rgba(5,10,28,0.84)',
				onAccent: '#0a1024'
			}
		: {
				sky: ['#fdf9ef', '#f8efdc', '#efdfbd'],
				ground: '#e5d5b3',
				ink: [88, 59, 25],
				accent: [148, 94, 34],
				pale: [166, 118, 56],
				gap: [116, 82, 40],
				panel: 'rgba(255,251,241,0.88)',
				onAccent: '#fffaf0'
			};

	// Camera basis and stereographic projection.
	const heading = az + roll;
	const cx = w / 2;
	const cy = h / 2;
	const scale = Math.min(w, h) / 2 / HALF_FOV;
	const right = [cos(heading), -sin(heading), 0];
	const up = [-sin(tilt) * sin(heading), -sin(tilt) * cos(heading), cos(tilt)];
	const forward = [cos(tilt) * sin(heading), cos(tilt) * cos(heading), sin(tilt)];
	const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	const camera = (v) => [dot(v, right), dot(v, up), dot(v, forward)];
	const screen = (x, y, z) => (z < FAR ? null : [cx + (scale * x) / (1 + z), cy - (scale * y) / (1 + z)]);
	const project = (v) => screen(...camera(v));
	const direction = (a, e) => [cos(e) * sin(a), cos(e) * cos(a), sin(e)];
	const horizonY = cy + scale * Math.tan((tilt * DEG) / 2);

	// The antisolar axis and its two tangents, already in camera space.
	const axis = camera(direction(az, alt));
	const axisUp = camera([-sin(alt) * sin(az), -sin(alt) * cos(az), cos(alt)]);
	const axisSide = camera([cos(az), -sin(az), 0]);
	const aroundAxis = (a, u, s) =>
		screen(
			axis[0] * a + axisUp[0] * u + axisSide[0] * s,
			axis[1] * a + axisUp[1] * u + axisSide[1] * s,
			axis[2] * a + axisUp[2] * u + axisSide[2] * s
		);

	const rings = new Map();
	const ring = (rho) => {
		let points = rings.get(rho);
		if (!points) {
			const c = cos(rho);
			const s = sin(rho);
			points = RING.map(([u, v]) => aroundAxis(c, s * u, s * v));
			rings.set(rho, points);
		}
		return points;
	};

	const fillStrip = (inner, outer) => {
		ctx.beginPath();
		let start = -1;
		for (let i = 0; i <= SEGMENTS + 1; i++) {
			const visible = i <= SEGMENTS && inner[i] && outer[i];
			if (visible && start < 0) start = i;
			if (visible || start < 0) continue;
			if (i - start > 1) {
				ctx.moveTo(...outer[start]);
				for (let j = start + 1; j < i; j++) ctx.lineTo(...outer[j]);
				for (let j = i - 1; j >= start; j--) ctx.lineTo(...inner[j]);
				ctx.closePath();
			}
			start = -1;
		}
		ctx.fill();
	};

	// paint(rho) returns [rgb, alpha] at the middle of each thin strip.
	const band = (from, to, steps, paint) => {
		const size = (to - from) / steps;
		const reach = dark ? 1 : 1.2; // hide seams when blending is not additive
		for (let i = 0; i < steps; i++) {
			const rho = from + i * size;
			const [rgb, alpha] = paint(rho + size / 2);
			if (alpha < 0.003) continue;
			ctx.fillStyle = rgba(rgb, alpha);
			fillStrip(ring(rho), ring(rho + size * reach));
		}
	};

	const strokePath = (at, from, to, step) => {
		ctx.beginPath();
		let open = false;
		for (let t = from; t <= to; t += step) {
			const p = project(at(t));
			if (p && open) ctx.lineTo(...p);
			else if (p) ctx.moveTo(...p);
			open = Boolean(p);
		}
		ctx.stroke();
	};

	// The horizon projects to a circle, or to a straight line at zero tilt.
	const clipHalf = (above) => {
		ctx.beginPath();
		const s = sin(tilt);
		if (Math.abs(s) < 0.001) {
			if (above) ctx.rect(0, 0, w, horizonY);
			else ctx.rect(0, horizonY, w, h - horizonY);
			ctx.clip();
			return;
		}
		const radius = scale / Math.abs(s);
		const middle = cy - (scale * cos(tilt)) / s;
		if (s > 0 !== above) ctx.rect(0, 0, w, h);
		ctx.moveTo(cx + radius, middle);
		ctx.arc(cx, middle, radius, 0, Math.PI * 2);
		ctx.clip('evenodd');
	};

	const drawGrid = () => {
		ctx.lineWidth = 0.7;
		ctx.strokeStyle = rgba(theme.ink, dark ? 0.13 : 0.17);
		for (let e = -75; e <= 75; e += 15) {
			if (e !== 0) strokePath((a) => direction(a, e), 0, 360, 3);
		}
		for (let a = 0; a < 360; a += 30) strokePath((e) => direction(a, e), -87, 87, 3);
	};

	const drawStars = () => {
		for (const star of STARS) {
			const p = project(star.v);
			if (!p || p[0] < 0 || p[0] > w || p[1] < 0 || p[1] > h) continue;
			ctx.fillStyle = rgba(theme.pale, star.alpha * (dark ? 1 : 0.45));
			ctx.beginPath();
			ctx.arc(p[0], p[1], star.size, 0, Math.PI * 2);
			ctx.fill();
		}
	};

	const drawBow = () => {
		// Alexander's dark band sits between the two bows.
		band(43.2, 50.4, 18, (rho) => [theme.gap, (dark ? 0.34 : 0.1) * Math.sin((Math.PI * (rho - 43.2)) / 7.2)]);
		if (dark) ctx.globalCompositeOperation = 'lighter';
		band(22, 40, 24, (rho) => [theme.pale, (dark ? 0.12 : 0.09) * ((rho - 22) / 18) ** 2]);
		band(38.8, 43.2, 44, (rho) => {
			const outside = Math.max(40 - rho, rho - 42, 0);
			const strength = outside ? 0.42 * Math.exp(-((outside / 0.5) ** 2)) : 1;
			return [spectrum((42 - rho) / 2, dark), (dark ? 0.8 : 0.72) * strength];
		});
		if (secondary) {
			band(50.4, 54.6, 42, (rho) => {
				const outside = Math.max(51 - rho, rho - 54, 0);
				const strength = outside ? 0.4 * Math.exp(-((outside / 0.35) ** 2)) : 1;
				return [spectrum((rho - 51) / 3, dark), (dark ? 0.27 : 0.3) * strength];
			});
		}
	};

	const drawRain = () => {
		const count = clamp(Math.round((w * h) / 90), 1800, RAIN.length);
		let bucket = -1;
		for (const drop of RAIN) {
			if (drop.rank >= count || (drop.secondary && !secondary)) continue;
			const p = aroundAxis(drop.axis, drop.up, drop.side);
			if (!p || p[0] < -4 || p[0] > w + 4 || p[1] < -4 || p[1] > h + 4) continue;
			if (drop.bucket !== bucket) {
				if (bucket >= 0) ctx.fill();
				bucket = drop.bucket;
				const colour = drop.tone === TONES ? theme.pale : spectrum(drop.tone / (TONES - 1), dark);
				ctx.fillStyle = rgba(colour, [0.26, 0.5, 0.88][drop.level] * (dark ? 1 : 0.75));
				ctx.beginPath();
			}
			const tall = drop.size * drop.stretch;
			ctx.rect(p[0] - drop.size / 2, p[1] - tall / 2, drop.size, tall);
			if (drop.glint) {
				ctx.rect(p[0] - 3, p[1] - 0.25, 6, 0.5);
				ctx.rect(p[0] - 0.25, p[1] - 4, 0.5, 8);
			}
		}
		if (bucket >= 0) ctx.fill();
	};

	const drawHalf = (above, strength) => {
		ctx.save();
		clipHalf(above);
		if (above) {
			const sky = ctx.createLinearGradient(0, 0, 0, Math.max(h * 0.2, Math.min(horizonY, h)));
			theme.sky.forEach((colour, i) => sky.addColorStop([0, 0.55, 1][i], colour));
			ctx.fillStyle = sky;
			ctx.fillRect(0, 0, w, h);
		}
		ctx.globalAlpha = strength;
		drawStars();
		drawGrid();
		drawBow();
		drawRain();
		ctx.restore();
	};

	ctx.fillStyle = theme.ground;
	ctx.fillRect(0, 0, w, h);
	if (below) drawHalf(false, 0.3);
	drawHalf(true, 1);

	// Luminous horizon with fine ticks.
	ctx.save();
	ctx.lineCap = 'round';
	for (const [width, alpha] of [
		[13, 0.05],
		[6, 0.12],
		[2.6, 0.26],
		[1, 0.95]
	]) {
		ctx.lineWidth = width;
		ctx.strokeStyle = rgba(theme.accent, alpha);
		strokePath((a) => direction(a, 0), 0, 360, 3);
	}
	ctx.strokeStyle = rgba(theme.accent, 0.6);
	for (let a = 0; a < 360; a += 15) {
		const p = project(direction(a, 0));
		if (!p) continue;
		ctx.beginPath();
		ctx.moveTo(p[0], p[1]);
		ctx.lineTo(p[0], p[1] + (a % 45 === 0 ? 7 : 4));
		ctx.stroke();
	}
	ctx.restore();

	// Lay out labels in stable index order, so hovering never moves its neighbours.
	const fontSize = Math.min(w, h) < 420 ? 11 : 12;
	const labelH = fontSize + 9;
	ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
	ctx.textAlign = 'left';
	ctx.textBaseline = 'middle';
	const points = [];
	marks.forEach((mark, index) => {
		if (!below && mark.alt < -0.5) return;
		const p = project(direction(mark.az, mark.alt));
		if (!p || p[0] < 0 || p[0] > w || p[1] < 0 || p[1] > h) return;
		points.push({
			index,
			x: p[0],
			y: p[1],
			active: index === selected || index === hover,
			text: String(mark.label ?? ''),
			box: null
		});
	});
	const markerBoxes = points.map((p) => ({ x: p.x - 8, y: p.y - 8, w: 16, h: 16 }));
	const labelBoxes = [];

	for (const point of points) {
		if (!point.text) continue;
		const room = w - 24;
		if (ctx.measureText(point.text).width > room) {
			let text = point.text;
			while (text.length > 1 && ctx.measureText(`${text}…`).width > room) {
				text = text.slice(0, -1);
			}
			point.text = `${text.trimEnd()}…`;
		}
		const bw = ctx.measureText(point.text).width + 12;
		const place = (dx, dy) => ({
			x: clamp(point.x + dx, 4, Math.max(4, w - bw - 4)),
			y: clamp(point.y + dy, 4, Math.max(4, h - labelH - 4)),
			w: bw,
			h: labelH
		});
		const choices = [12, 26, 44].flatMap((d) => [
			place(d, -labelH / 2),
			place(-bw - d, -labelH / 2),
			place(-bw / 2, -d - labelH),
			place(-bw / 2, d),
			place(d * 0.7, -d - labelH),
			place(-bw - d * 0.7, -d - labelH),
			place(d * 0.7, d),
			place(-bw - d * 0.7, d)
		]);
		const free = choices.find((box) => ![...markerBoxes, ...labelBoxes].some((other) => overlaps(box, other)));
		// A crowded label is dropped, unless its marker is the one in use.
		point.box = free ?? (point.active ? choices[2] : null);
		if (point.box) labelBoxes.push(point.box);
	}

	// Compass names give way to marker labels.
	ctx.textAlign = 'center';
	COMPASS.forEach((name, i) => {
		const p = project(direction(i * 45, 0));
		if (!p) return;
		const nameW = ctx.measureText(name).width;
		const box = { x: p[0] - nameW / 2, y: p[1] + 11, w: nameW, h: fontSize + 2 };
		if (box.x < 2 || box.x + box.w > w - 2 || box.y < 0 || box.y + box.h > h) return;
		if ([...markerBoxes, ...labelBoxes].some((other) => overlaps(box, other))) return;
		ctx.fillStyle = rgba(theme.ink, i % 2 ? 0.66 : 0.95);
		ctx.fillText(name, p[0], box.y + box.h / 2);
	});

	// Draw active markers last, so they stay on top.
	ctx.textAlign = 'left';
	const drawn = [...points].sort((a, b) => Number(a.active) - Number(b.active));
	for (const point of drawn) {
		const { x, y, active, box } = point;
		ctx.lineWidth = active ? 1.8 : 1.2;
		ctx.strokeStyle = rgba(theme.accent, active ? 1 : 0.85);
		if (box) {
			const nearX = clamp(x, box.x, box.x + box.w);
			const nearY = clamp(y, box.y, box.y + box.h);
			const gap = Math.hypot(nearX - x, nearY - y);
			if (gap > 15) {
				ctx.beginPath();
				ctx.moveTo(x + ((nearX - x) * 7) / gap, y + ((nearY - y) * 7) / gap);
				ctx.lineTo(nearX, nearY);
				ctx.stroke();
			}
			ctx.fillStyle = active ? rgba(theme.accent, 1) : theme.panel;
			ctx.fillRect(box.x, box.y, box.w, box.h);
			ctx.fillStyle = active ? theme.onAccent : rgba(theme.ink, 1);
			ctx.fillText(point.text, box.x + 6, box.y + box.h / 2);
		}
		if (active) {
			ctx.fillStyle = rgba(theme.accent, 0.22);
			ctx.beginPath();
			ctx.arc(x, y, 12, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.fillStyle = theme.panel;
		ctx.beginPath();
		ctx.arc(x, y, active ? 7 : 5, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = rgba(theme.accent, 1);
		ctx.beginPath();
		ctx.arc(x, y, active ? 3 : 1.8, 0, Math.PI * 2);
		ctx.fill();
	}

	// Marker centre first, then its label, then a 44px touch target.
	return function hit(x, y) {
		if (!(x >= 0 && x <= w && y >= 0 && y <= h)) return -1;
		let nearest = null;
		let distance = Infinity;
		for (const point of points) {
			const d = Math.hypot(point.x - x, point.y - y);
			if (d < distance) {
				nearest = point;
				distance = d;
			}
		}
		if (nearest && distance <= 10) return nearest.index;
		for (let i = drawn.length - 1; i >= 0; i--) {
			const box = drawn[i].box;
			if (box && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
				return drawn[i].index;
			}
		}
		return nearest && distance <= 22 ? nearest.index : -1;
	};
}
