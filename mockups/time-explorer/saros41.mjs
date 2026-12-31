// saros41.mjs
const TAU = Math.PI * 2;
const MONTHS = 223;
const TURN = MONTHS / 4; // synodic months in one turn of the spiral
const SWEEP = TAU / TURN;
const START = 0.27; // spiral centreline at month 0; all lengths are in plate radii
const PITCH = 0.155;
const MODULE = 1.06 / MONTHS; // pitch radius per tooth, shared so that the wheels mesh
const GEAR_Z = -0.09;

// Illustrative train: each wheel meshes with its parent in direction `dir` (degrees, 90 = down).
const TRAIN = [
	{ teeth: 223 },
	{ teeth: 53, parent: 0, dir: 90, rose: true },
	{ teeth: 38, parent: 1, dir: 0 },
	{ teeth: 38, parent: 1, dir: 180 },
	{ teeth: 27, parent: 2, dir: -35, rose: true },
	{ teeth: 27, parent: 3, dir: 215, rose: true }
];

const DARK = {
	bg: ['#1a2442', '#070b18'],
	star: '#f6e3b4',
	face: ['#2a3152', '#111830'],
	well: '#0a1020',
	brass: ['#f6e2ab', '#c79d55', '#6a4a22'],
	rose: ['#f3b9ae', '#b65a62', '#5c2433'],
	line: '#e6c57f',
	cell: 'rgba(240,206,132,0.07)',
	past: 'rgba(222,92,116,0.17)',
	ink: '#f8e8c2',
	solar: ['#fff6d2', '#ffc94d'],
	lunar: ['#ffe9ef', '#ff7fa8'],
	needle: '#ff6b7d',
	shade: 'rgba(0,0,0,0.45)'
};
const LIGHT = {
	bg: ['#fffaf0', '#eee1c8'],
	star: '#b48a42',
	face: ['#fffdf6', '#f0e3c9'],
	well: '#d9c7a4',
	brass: ['#f4dda4', '#bd9049', '#77532a'],
	rose: ['#efb5aa', '#ae5059', '#6e2c3a'],
	line: '#8d682f',
	cell: 'rgba(150,108,42,0.08)',
	past: 'rgba(196,58,88,0.13)',
	ink: '#4b351a',
	solar: ['#ffe08a', '#c98207'],
	lunar: ['#ffc4d6', '#cf3f72'],
	needle: '#b52b45',
	shade: 'rgba(84,56,20,0.24)'
};

const num = (value, fallback) => (Number.isFinite(value) ? value : fallback);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const radius = (month) => START + (PITCH * month) / TURN;

/** Draws the Saros dial. Returns hit(x, y): the nearest event index in CSS pixels, or -1. */
export function saros41(canvas, options = {}) {
	const { dark = false, selected = -1, hover = -1 } = options;
	const events = Array.isArray(options.events) ? options.events : [];
	const roll = (num(options.roll, 0) * Math.PI) / 180;
	const tilt = (clamp(num(options.tilt, 65), 15, 80) * Math.PI) / 180;
	const phase = ((num(options.phase, 0) % MONTHS) + MONTHS) % MONTHS;
	const ctx = canvas.getContext('2d');
	if (!ctx) return () => -1;

	const w = canvas.clientWidth || 300;
	const h = canvas.clientHeight || w;
	const dpr = globalThis.devicePixelRatio || 1;
	const backing = [Math.round(w * dpr), Math.round(h * dpr)];
	if (canvas.width !== backing[0]) canvas.width = backing[0];
	if (canvas.height !== backing[1]) canvas.height = backing[1];

	const pal = dark ? DARK : LIGHT;
	const sy = Math.sin(tilt);
	const cz = Math.cos(tilt);
	// The scale ignores tilt, so the dial does not grow or shrink while it is being tilted.
	const R = Math.max(1, Math.min((w - 12) / 2.2, (h - 12) / 2.68));
	const cx = w / 2;
	const cy = h / 2 + (R * (1.07 * sy - (1.58 * sy + 0.125 * cz))) / 2;
	const pt = (x, y, z = 0) => [cx + x * R, cy + y * R * sy - z * R * cz];
	const pol = (r, a, z = 0) => pt(r * Math.cos(a), r * Math.sin(a), z);
	const angle = (month) => roll - Math.PI / 2 + month * SWEEP;
	const px = clamp(R / 190, 0.55, 1.5); // hairline weight

	const trace = (points, close = true) => {
		points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
		if (close) ctx.closePath();
	};
	const fill = (style) => {
		ctx.fillStyle = style;
		ctx.fill();
	};
	const stroke = (style, width) => {
		ctx.strokeStyle = style;
		ctx.lineWidth = width;
		ctx.stroke();
	};
	const disc = (r, z = 0, x = 0, y = 0) => {
		const [X, Y] = pt(x, y, z);
		ctx.beginPath();
		ctx.ellipse(X, Y, r * R, r * R * sy, 0, 0, TAU);
	};
	const circle = (x, y, r) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
	};
	const metal = (tone, r, z = 0, x = 0, y = 0) => {
		const [X, Y] = pt(x, y, z);
		const g = ctx.createLinearGradient(X - r * R, Y - r * R * sy, X + r * R, Y + r * R * sy);
		[
			[0, 0],
			[0.34, 1],
			[0.5, 0],
			[0.64, 1],
			[1, 2]
		].forEach(([at, i]) => g.addColorStop(at, tone[i]));
		return g;
	};
	const glow = (x, y, r, inner, outer) => {
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, inner);
		g.addColorStop(1, outer);
		return g;
	};
	const text = (label, at, size, color) => {
		ctx.save();
		ctx.translate(at[0], at[1]);
		ctx.scale(1, sy); // lettering lies in the plane of the dial
		ctx.font = `600 ${size}px ui-sans-serif, system-ui, sans-serif`;
		ctx.fillStyle = color;
		ctx.fillText(label, 0, 0);
		ctx.restore();
	};
	// Strip of the spiral band between two months, following both curved edges.
	const band = (from, to) => {
		const steps = Math.max(2, Math.ceil((to - from) * 2));
		const outer = [];
		const inner = [];
		for (let i = 0; i <= steps; i++) {
			const m = from + ((to - from) * i) / steps;
			outer.push(pol(radius(m) + PITCH / 2, angle(m)));
			inner.unshift(pol(radius(m) - PITCH / 2, angle(m)));
		}
		trace([...outer, ...inner]);
	};

	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, w, h);
	ctx.save();
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.lineJoin = ctx.lineCap = 'round';

	// Background and a fixed pseudo-random starfield.
	ctx.fillStyle = glow(cx, cy, Math.max(w, h) * 0.78, pal.bg[0], pal.bg[1]);
	ctx.fillRect(0, 0, w, h);
	let seed = 41;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	for (let i = 0; i < clamp((w * h) / 2600, 24, 170); i++) {
		ctx.globalAlpha = (dark ? 0.14 : 0.07) + random() * (dark ? 0.5 : 0.17);
		circle(random() * w, random() * h, 0.35 + random() * 0.8);
		fill(pal.star);
	}
	ctx.globalAlpha = 1;

	// Gear train. The 223-tooth wheel turns with the pointer; the others follow tooth for tooth.
	const wheels = [];
	for (const { teeth, parent, dir = 0, rose } of TRAIN) {
		const r = teeth * MODULE;
		const wheel = { teeth, r, x: 0, y: 0, turn: phase * SWEEP, tone: rose ? pal.rose : pal.brass };
		if (parent !== undefined) {
			const p = wheels[parent];
			const d = (dir * Math.PI) / 180;
			wheel.x = p.x + (p.r + r) * Math.cos(d);
			wheel.y = p.y + (p.r + r) * Math.sin(d);
			wheel.turn = d + Math.PI - Math.PI / teeth + ((d - p.turn) * p.teeth) / teeth;
		}
		wheels.push(wheel);
	}
	const around = (g, r, a, z) => pt(g.x + r * Math.cos(a), g.y + r * Math.sin(a), z);
	const profile = (g, z) => {
		const points = [];
		for (let i = 0; i < g.teeth; i++) {
			for (const [offset, height] of [
				[-0.29, -2.3],
				[-0.13, 2],
				[0.13, 2],
				[0.29, -2.3]
			]) {
				points.push(around(g, g.r + height * MODULE, g.turn + ((i + offset) * TAU) / g.teeth, z));
			}
		}
		ctx.beginPath();
		trace(points);
	};
	for (const g of wheels) {
		disc(g.r * 1.03, GEAR_Z - 0.07, g.x, g.y);
		fill(pal.shade);
		profile(g, GEAR_Z - 0.035);
		fill(g.tone[2]);
		profile(g, GEAR_Z);
		fill(metal(g.tone, g.r, GEAR_Z, g.x, g.y));
		stroke(g.tone[2], 0.45 * px);
		if (g === wheels[0]) continue; // its centre is hidden by the dial plate
		for (let i = 0; i < 5; i++) {
			const points = [];
			for (let j = 0; j <= 6; j++)
				points.push(around(g, g.r * 0.76, g.turn + ((i + 0.12 + j * 0.127) * TAU) / 5, GEAR_Z));
			for (let j = 6; j >= 0; j--)
				points.push(around(g, g.r * 0.38, g.turn + ((i + 0.2 + j * 0.1) * TAU) / 5, GEAR_Z));
			ctx.beginPath();
			trace(points);
			fill(pal.well);
			stroke(g.tone[0], 0.5 * px);
		}
		disc(g.r * 0.85, GEAR_Z, g.x, g.y);
		stroke(g.tone[2], 0.6 * px);
		disc(g.r * 0.16, GEAR_Z, g.x, g.y);
		fill(pal.needle);
		stroke(g.tone[0], px);
	}

	// Dial plate: side wall, brass rim, enamel face and rivets.
	const [, top] = pt(0, 0);
	const [, base] = pt(0, 0, -0.06);
	ctx.beginPath();
	ctx.ellipse(cx, base, R, R * sy, 0, 0, Math.PI);
	ctx.ellipse(cx, top, R, R * sy, 0, Math.PI, TAU);
	ctx.closePath();
	fill(pal.brass[2]);
	disc(1);
	fill(metal(pal.brass, 1));
	disc(0.972);
	fill(glow(cx - R * 0.3, cy - R * 0.4 * sy, R * 1.5, pal.face[0], pal.face[1]));
	stroke(pal.brass[2], px);
	for (let i = 0; i < 12; i++) {
		const [x, y] = pol(0.986, roll + (i * TAU) / 12);
		circle(x, y, 0.007 * R);
		fill(pal.brass[2]);
	}

	// Spiral: alternating cells, elapsed months, dividers and one continuous edge line.
	ctx.beginPath();
	for (let m = 0; m < MONTHS; m += 2) band(m, m + 1);
	fill(pal.cell);
	if (phase > 0) {
		ctx.beginPath();
		band(0, phase);
		fill(pal.past);
	}
	for (const major of [false, true]) {
		ctx.beginPath();
		for (let m = 0; m <= MONTHS; m++) {
			if ((m % 10 === 0) !== major) continue;
			trace([pol(radius(m) - PITCH / 2, angle(m)), pol(radius(m) + PITCH / 2, angle(m))], false);
		}
		ctx.globalAlpha = major ? 0.8 : 0.36;
		stroke(pal.line, (major ? 1 : 0.6) * px);
	}
	const edge = [];
	for (let m = 0; m <= MONTHS + TURN; m += 0.5) edge.push(pol(radius(m) - PITCH / 2, angle(m)));
	ctx.beginPath();
	trace(edge, false);
	ctx.globalAlpha = 0.9;
	stroke(pal.line, 1.1 * px);
	ctx.globalAlpha = 1;

	// Event positions: solar in the outer half of a cell, lunar in the inner half.
	const dots = [];
	events.forEach((event, index) => {
		if (!event || !Number.isInteger(event.slot) || event.slot < 0 || event.slot >= MONTHS) return;
		const month = event.slot + 0.5;
		const r = radius(month) + (event.lunar ? -0.2 : 0.2) * PITCH;
		const [x, y] = pol(r, angle(month));
		const size = Math.max(1.9, Math.min(0.024, r * SWEEP * 0.46) * R);
		dots.push({ index, x, y, size, slot: event.slot, lunar: Boolean(event.lunar), kind: String(event.kind ?? '') });
	});
	if (0.032 * R >= 8) {
		const taken = new Set(dots.map((dot) => dot.slot));
		for (let m = 10; m < MONTHS; m += 10) {
			if (!taken.has(m - 1)) text(String(m), pol(radius(m - 0.5), angle(m - 0.5)), 0.032 * R, pal.ink);
		}
	}

	const drawDot = (dot, grow = 1) => {
		const { x, y, lunar, kind } = dot;
		const size = dot.size * grow;
		const [core, color] = lunar ? pal.lunar : pal.solar;
		const penumbral = /penumbral/i.test(kind);
		ctx.globalAlpha = penumbral ? 0.18 : 0.4;
		circle(x, y, size * 2.3);
		fill(glow(x, y, size * 2.3, color, `${color}00`));
		ctx.globalAlpha = penumbral ? 0.5 : 1;
		circle(x, y, size);
		fill(glow(x, y, size * 1.15, core, color));
		ctx.globalAlpha = 1;
		stroke(color, 0.8 * px);
		if (/annular/i.test(kind)) {
			circle(x, y, size * 0.52);
			fill(pal.face[1]);
		} else if (/partial/i.test(kind)) {
			ctx.beginPath();
			ctx.arc(x, y, size * 0.85, -Math.PI / 2, Math.PI / 2);
			ctx.closePath();
			fill(pal.face[1]);
		}
	};
	dots.forEach((dot) => drawDot(dot));

	// Pointer: raised at the hub, with its tip on the plate so tilt does not shift the reading.
	const a = angle(phase);
	const reach = radius(phase);
	const needle = (lift, dx = 0, dy = 0) => {
		const side = (r, half, z) => {
			const p = pt(r * Math.cos(a) - half * Math.sin(a), r * Math.sin(a) + half * Math.cos(a), z);
			return [p[0] + dx, p[1] + dy];
		};
		const tip = reach + PITCH * 0.46;
		ctx.beginPath();
		trace([side(0.1, 0.014, lift), side(tip, 0.0015, 0), side(tip, -0.0015, 0), side(0.1, -0.014, lift)]);
	};
	needle(0, 1.5 * px, 2.5 * px);
	fill(pal.shade);
	needle(0.04);
	fill(pal.needle);
	stroke(pal.brass[0], 0.45 * px);
	const [fx, fy] = pol(reach, a);
	circle(fx, fy, Math.max(2.2, 0.017 * R));
	fill(pal.needle);
	stroke(pal.brass[0], 1.1 * px);

	// Hover and selection are drawn above the pointer.
	for (const index of new Set([hover, selected])) {
		const dot = dots.find((item) => item.index === index);
		if (!dot) continue;
		const chosen = index === selected;
		const color = (dot.lunar ? pal.lunar : pal.solar)[1];
		ctx.beginPath();
		band(dot.slot, dot.slot + 1);
		stroke(color, (chosen ? 2 : 1.2) * px);
		drawDot(dot, chosen ? 1.45 : 1.2);
		circle(dot.x, dot.y, dot.size * 1.45 + 2.5);
		stroke(pal.ink, chosen ? 1.6 : 1);
		if (chosen) {
			circle(dot.x, dot.y, dot.size * 1.45 + 5.5);
			stroke(color, 1.2);
		}
	}

	// Hub medallion with the current month, 1 to 223.
	disc(0.158, 0);
	fill(pal.brass[2]);
	disc(0.155, 0.04);
	fill(metal(pal.brass, 0.155, 0.04));
	disc(0.128, 0.04);
	fill(pal.face[1]);
	stroke(pal.brass[2], px);
	text(String(Math.floor(phase) + 1), pt(0, 0, 0.04), Math.max(9, 0.105 * R), pal.ink);
	ctx.restore();

	const reachPx = Math.max(14, 0.06 * R);
	return (x, y) => {
		let best = -1;
		let nearest = reachPx;
		for (const dot of dots) {
			const distance = Math.hypot(x - dot.x, y - dot.y);
			if (distance < nearest) {
				nearest = distance;
				best = dot.index;
			}
		}
		return best;
	};
}
