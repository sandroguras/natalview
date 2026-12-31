// tracks77.mjs
// Canvas2D planetary timeline. Pure drawing: all times are numeric Julian dates.
const TAU = Math.PI * 2;
const SERIF = 'Georgia, "Iowan Old Style", "Times New Roman", serif';
const SYMBOL = '"Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", serif';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const THEMES = {
	dark: {
		sky: ['#080720', '#100d32', '#1a1140'],
		haze: ['#5b3fa8', '#235a8c'],
		star: '#fff3d6',
		head: ['#0d0b29', '#15113a'],
		rule: '#c9a35c',
		text: '#f7efdc',
		soft: '#c9bfdc',
		grid: '#b9a8ff',
		now: '#ffd978',
		select: '#fff0b8',
		fill: [0.44, 0.2],
		lift: '#ffffff',
		edge: '#070618'
	},
	light: {
		sky: ['#fdf8ea', '#f7edd6', '#eddfc0'],
		haze: ['#e5bd78', '#d9a58c'],
		star: '#96703a',
		head: ['#fbf4e2', '#f0e3c7'],
		rule: '#8d6530',
		text: '#2b1d10',
		soft: '#665036',
		grid: '#8a6636',
		now: '#b32850',
		select: '#6d430f',
		fill: [0.4, 0.2],
		lift: '#4a2c10',
		edge: '#fffaf0'
	}
};

function rgb(hex) {
	let h = String(hex || '').replace('#', '');
	if (h.length === 3) h = [...h].map((d) => d + d).join('');
	return /^[\da-f]{6}/i.test(h) ? [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) : [154, 140, 190];
}
const rgba = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;
const mix = (a, b, k) => {
	const to = rgb(b);
	return `rgb(${rgb(a)
		.map((v, i) => Math.round(v + (to[i] - v) * k))
		.join(',')})`;
};

// Seeded, so stars and craters stay still between hover redraws.
function random(seed) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function layout(W, H, start, end, rows) {
	const left = Math.min(W, clamp(W * 0.28, 64, 142));
	const right = Math.max(left, W - 8);
	const top = 36;
	const bottom = Math.max(top, H - 10);
	const gap = 5;
	const span = end - start;
	const weights = rows.map((r) => (r.minor ? 0.66 : 1));
	const total = weights.reduce((a, b) => a + b, 0) || 1;
	const room = Math.max(0, bottom - top - gap * Math.max(0, rows.length - 1));
	const xAt = (t) => (span > 0 ? left + ((t - start) / span) * (right - left) : left);
	const segs = [];
	let y = top;
	const bands = rows.map((row, i) => {
		const h = (room * weights[i]) / total;
		const band = { row, y0: y, y1: y + h };
		for (const seg of row.segments || []) {
			const x0 = clamp(xAt(seg.start), left, right);
			const x1 = clamp(xAt(seg.end), left, right);
			if (x1 > x0) segs.push({ seg, x0, x1, y0: y, y1: y + h, minor: !!row.minor });
		}
		y += h + gap;
		return band;
	});
	return { left, right, top, bottom, span, xAt, bands, segs };
}

function disc(c, x, y, rx, ry, rot, color) {
	c.fillStyle = color;
	c.beginPath();
	c.ellipse(x, y, rx, ry, rot, 0, TAU);
	c.fill();
}
function radial(c, x0, y0, r0, x1, y1, r1, stops) {
	const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1);
	stops.forEach(([at, color]) => g.addColorStop(at, color));
	return g;
}
function vertical(c, y0, y1, colors) {
	const g = c.createLinearGradient(0, y0, 0, y1);
	colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
	return g;
}

// Surface painters work on a unit disc, already clipped.
function mottle(c, rand, n, colors, lo, hi) {
	for (let i = 0; i < n; i++) {
		const a = rand() * TAU;
		const d = Math.sqrt(rand()) * 0.95;
		const s = lo + rand() * (hi - lo);
		disc(c, Math.cos(a) * d, Math.sin(a) * d, s, s * (0.4 + rand() * 0.5), rand() * 3, colors[i % colors.length]);
	}
}
function craters(c, rand, n, shade, rim) {
	for (let i = 0; i < n; i++) {
		const a = rand() * TAU;
		const d = Math.sqrt(rand()) * 0.93;
		const s = 0.035 + rand() ** 3 * 0.16;
		const x = Math.cos(a) * d;
		const y = Math.sin(a) * d;
		const squash = Math.max(0.3, Math.sqrt(1 - d * d)); // foreshortened towards the limb
		disc(c, x + s * 0.18, y + s * 0.18, s * squash * 1.12, s * 1.12, a, rim);
		disc(c, x, y, s * squash, s, a, shade);
	}
}
function bands(c, rand, list) {
	for (const [y, h, color] of list) {
		const phase = rand() * TAU;
		const wave = (x) => Math.sin(x * 9 + phase) * 0.018 + x * x * 0.07;
		c.fillStyle = color;
		c.beginPath();
		for (let x = -1; x <= 1.01; x += 0.1) c.lineTo(x, y + wave(x));
		for (let x = 1; x >= -1.01; x -= 0.1) c.lineTo(x, y + h + wave(x + 0.4));
		c.closePath();
		c.fill();
	}
}
function streak(c, points, width, color) {
	c.strokeStyle = color;
	c.lineWidth = width;
	c.beginPath();
	c.moveTo(points[0], points[1]);
	c.bezierCurveTo(...points.slice(2));
	c.stroke();
}
function eclipse(sign) {
	return (c, rand) => {
		craters(c, rand, 9, 'rgba(0,0,0,.28)', 'rgba(190,180,230,.12)');
		c.strokeStyle = sign < 0 ? '#ffe3a0' : '#ffb0a4';
		c.lineWidth = 0.17;
		c.beginPath();
		c.arc(0, 0, 0.95, sign < 0 ? Math.PI * 1.08 : Math.PI * 0.08, sign < 0 ? Math.PI * 1.92 : Math.PI * 0.92);
		c.stroke();
		disc(c, 0.62, 0.62 * sign, 0.16, 0.16, 0, '#ffffff');
	};
}

// size: body radius inside its box; wide: half-width of the box including rings.
const BODIES = [
	{
		size: 0.78,
		wide: 1,
		glow: '#ffae2e',
		base: ['#fffbe0', '#ffc845', '#e8661a'],
		star: true,
		paint(c, rand) {
			mottle(c, rand, 34, ['rgba(255,250,190,.32)', 'rgba(222,84,10,.2)'], 0.05, 0.17);
			disc(c, 0.3, 0.2, 0.08, 0.05, 0.3, 'rgba(120,40,5,.65)');
			disc(c, 0.45, 0.13, 0.045, 0.03, 0.3, 'rgba(120,40,5,.6)');
		}
	},
	{
		size: 0.88,
		wide: 1,
		glow: '#cfd8f4',
		base: ['#fbf8ee', '#cfccc6', '#8d8b91'],
		paint(c, rand) {
			const maria = 'rgba(82,84,100,.42)';
			disc(c, -0.3, -0.35, 0.32, 0.26, 0.2, maria);
			disc(c, 0.18, -0.3, 0.22, 0.19, 0, maria);
			disc(c, 0.4, -0.05, 0.24, 0.17, 0.7, maria);
			disc(c, -0.52, 0.08, 0.24, 0.38, 0.2, maria);
			craters(c, rand, 17, 'rgba(90,88,100,.36)', 'rgba(255,255,250,.45)');
			for (let i = 0; i < 9; i++) {
				const a = (i / 9) * TAU;
				streak(
					c,
					[
						-0.1,
						0.66,
						-0.1,
						0.66,
						-0.1 + Math.cos(a) * 0.2,
						0.66 + Math.sin(a) * 0.2,
						-0.1 + Math.cos(a) * 0.42,
						0.66 + Math.sin(a) * 0.42
					],
					0.025,
					'rgba(255,255,250,.4)'
				);
			}
			disc(c, -0.1, 0.66, 0.07, 0.06, 0, '#fffdf4');
		}
	},
	{
		size: 0.82,
		wide: 1,
		glow: '#b9a894',
		base: ['#e8dccb', '#a59687', '#5f554f'],
		paint(c, rand) {
			mottle(c, rand, 12, ['rgba(70,56,48,.2)', 'rgba(240,220,190,.16)'], 0.1, 0.3);
			craters(c, rand, 30, 'rgba(56,46,42,.42)', 'rgba(255,240,218,.42)');
		}
	},
	{
		size: 0.88,
		wide: 1,
		glow: '#ffdf9e',
		base: ['#fffbe6', '#f0cf8c', '#b87a3a'],
		paint(c, rand) {
			for (let i = 0; i < 13; i++) {
				const y = -0.95 + i * 0.16;
				const bend = 0.2 + rand() * 0.22;
				streak(
					c,
					[-1, y + bend, -0.4, y - bend * 0.5, 0.3, y - bend * 0.4, 1, y + bend],
					0.05 + rand() * 0.08,
					i % 2 ? 'rgba(255,253,232,.42)' : 'rgba(176,108,44,.26)'
				);
			}
		}
	},
	{
		size: 0.86,
		wide: 1,
		glow: '#ff7d4d',
		base: ['#ffc190', '#d3683a', '#7c2c1c'],
		paint(c, rand) {
			mottle(c, rand, 15, ['rgba(92,34,26,.34)', 'rgba(255,196,140,.22)'], 0.08, 0.27);
			disc(c, 0.12, 0.25, 0.44, 0.13, -0.2, 'rgba(74,30,28,.42)');
			streak(c, [-0.5, 0.03, -0.2, -0.08, 0.1, 0.08, 0.42, -0.02], 0.05, 'rgba(62,18,16,.7)');
			craters(c, rand, 7, 'rgba(90,30,20,.3)', 'rgba(255,205,160,.3)');
			disc(c, 0.05, -0.93, 0.42, 0.16, 0.04, 'rgba(255,252,246,.94)');
			disc(c, 0, 0.98, 0.26, 0.08, 0, 'rgba(255,250,244,.8)');
		}
	},
	{
		size: 0.94,
		wide: 1,
		glow: '#eebf8b',
		base: ['#fff3da', '#e4c29a', '#9c6a48'],
		tilt: -0.12,
		paint(c, rand) {
			bands(c, rand, [
				[-0.98, 0.2, 'rgba(120,88,76,.5)'],
				[-0.68, 0.09, 'rgba(172,112,74,.5)'],
				[-0.46, 0.22, 'rgba(158,78,44,.72)'],
				[-0.18, 0.1, 'rgba(255,250,232,.6)'],
				[-0.03, 0.04, 'rgba(180,120,80,.4)'],
				[0.12, 0.23, 'rgba(146,72,44,.7)'],
				[0.44, 0.08, 'rgba(190,130,90,.5)'],
				[0.6, 0.08, 'rgba(140,96,76,.45)'],
				[0.76, 0.24, 'rgba(112,84,78,.5)']
			]);
			disc(c, 0.32, 0.37, 0.25, 0.15, 0, 'rgba(255,236,210,.85)');
			disc(c, 0.32, 0.37, 0.19, 0.105, 0, '#c04f31');
			disc(c, 0.3, 0.36, 0.09, 0.045, 0, '#e08760');
		}
	},
	{
		size: 0.64,
		wide: 1.36,
		glow: '#ecd296',
		base: ['#fff6d8', '#e2c488', '#94703e'],
		tilt: -0.32,
		ring: true,
		paint(c, rand) {
			bands(c, rand, [
				[-0.98, 0.22, 'rgba(136,116,84,.5)'],
				[-0.6, 0.12, 'rgba(190,146,84,.45)'],
				[-0.32, 0.14, 'rgba(255,248,218,.5)'],
				[-0.06, 0.12, 'rgba(176,128,70,.42)'],
				[0.3, 0.12, 'rgba(160,116,66,.45)'],
				[0.6, 0.3, 'rgba(126,98,66,.42)']
			]);
			c.strokeStyle = 'rgba(40,24,14,.5)'; // the rings' shadow on the globe
			c.lineWidth = 0.12;
			c.beginPath();
			c.ellipse(0, -0.06, 1.25, 0.34, 0, 0, Math.PI);
			c.stroke();
		}
	},
	{ size: 0.76, wide: 1, glow: '#ffd27a', base: ['#4b4470', '#262146', '#0e0b22'], dim: true, paint: eclipse(-1) },
	{ size: 0.76, wide: 1, glow: '#f0716c', base: ['#573754', '#2c1a36', '#12091b'], dim: true, paint: eclipse(1) }
];
const bodyOf = (planet) => BODIES[planet] || BODIES[7];

function rings(c, front) {
	c.save();
	c.scale(1, 0.29);
	for (const [r, w, color] of [
		[1.32, 0.12, 'rgba(150,122,86,.6)'],
		[1.55, 0.29, 'rgba(238,212,156,.92)'],
		[1.62, 0.03, 'rgba(150,112,66,.6)'],
		[1.9, 0.24, 'rgba(208,176,122,.85)'],
		[2.07, 0.035, 'rgba(246,226,180,.65)']
	]) {
		c.strokeStyle = color;
		c.lineWidth = w;
		c.beginPath();
		c.arc(0, 0, r, front ? 0 : Math.PI, front ? Math.PI : TAU);
		c.stroke();
	}
	c.restore();
}

function drawPlanet(c, planet, x, y, R, dark) {
	const b = bodyOf(planet);
	const r = R * b.size;
	c.save();
	c.translate(x, y);
	c.scale(r, r);
	const halo = b.star || b.dim ? 1.65 : 1.4;
	const strength = (b.star || b.dim ? 0.75 : 0.36) * (dark ? 1 : 0.6);
	disc(
		c,
		0,
		0,
		halo,
		halo,
		0,
		radial(c, 0, 0, 0.8, 0, 0, halo, [
			[0, rgba(b.glow, strength)],
			[1, rgba(b.glow, 0)]
		])
	);
	if (b.star) {
		for (let i = 0; i < 24; i++) {
			const a = (i / 24) * TAU;
			const far = i % 2 ? 1.14 : 1.27;
			c.strokeStyle = rgba(dark ? '#ffd56e' : '#d98316', 0.6);
			c.lineWidth = 0.045;
			c.beginPath();
			c.moveTo(Math.cos(a) * 1.03, Math.sin(a) * 1.03);
			c.lineTo(Math.cos(a) * far, Math.sin(a) * far);
			c.stroke();
		}
	}
	if (b.tilt) c.rotate(b.tilt);
	if (b.ring) rings(c, false);
	c.save();
	c.beginPath();
	c.arc(0, 0, 1, 0, TAU);
	c.clip();
	const focus = b.star ? 0 : -0.35;
	c.fillStyle = radial(
		c,
		focus,
		focus,
		0.05,
		0,
		0,
		1.1,
		b.base.map((color, i) => [i / 2, color])
	);
	c.fillRect(-1, -1, 2, 2);
	b.paint(c, random(planet * 977 + 41));
	if (!b.star && !b.dim) {
		c.fillStyle = radial(c, -0.42, -0.46, 0.25, -0.2, -0.22, 1.42, [
			[0, 'rgba(8,4,24,0)'],
			[0.5, 'rgba(8,4,24,.1)'],
			[0.78, 'rgba(8,4,24,.46)'],
			[1, 'rgba(8,4,24,.86)']
		]);
		c.fillRect(-1, -1, 2, 2);
		c.fillStyle = radial(c, -0.4, -0.45, 0, -0.4, -0.45, 0.55, [
			[0, 'rgba(255,255,255,.36)'],
			[1, 'rgba(255,255,255,0)']
		]);
		c.fillRect(-1, -1, 2, 2);
	}
	c.restore();
	c.strokeStyle = rgba(b.glow, dark ? 0.5 : 0.75);
	c.lineWidth = 0.05;
	c.beginPath();
	c.arc(0, 0, 1, 0, TAU);
	c.stroke();
	if (b.ring) rings(c, true);
	c.restore();
}

function measure(c, text, font) {
	c.font = font;
	return c.measureText(text).width;
}
function write(c, text, x, y, font, color) {
	c.font = font;
	c.fillStyle = color;
	c.fillText(text, x, y);
}
// Shrinks first, then shortens with an ellipsis.
function writeFitted(c, text, x, y, width, size, least, weight, color) {
	let s = size;
	const font = () => `${weight} ${s}px ${SERIF}`;
	while (s > least && measure(c, text, font()) > width) s -= 0.5;
	let out = text;
	if (measure(c, out, font()) > width) {
		const chars = [...text];
		while (chars.length && measure(c, `${chars.join('')}…`, font()) > width) chars.pop();
		out = chars.length ? `${chars.join('').trimEnd()}…` : '';
	}
	if (out) write(c, out, x, y, font(), color);
}

function drawSky(c, W, H, th, dark) {
	c.fillStyle = vertical(c, 0, H, th.sky);
	c.fillRect(0, 0, W, H);
	[
		[0.74, 0.2, 0.6],
		[0.36, 0.84, 0.55]
	].forEach(([x, y, r], i) => {
		const R = Math.max(W, H) * r;
		c.fillStyle = radial(c, W * x, H * y, 0, W * x, H * y, R, [
			[0, rgba(th.haze[i], 0.2)],
			[1, rgba(th.haze[i], 0)]
		]);
		c.fillRect(0, 0, W, H);
	});
	c.lineWidth = 0.6; // faint armillary arcs, like an engraved plate
	for (let i = 0; i < 5; i++) {
		c.strokeStyle = rgba(th.rule, 0.11);
		c.beginPath();
		c.arc(W * 0.82, H * 1.12, H * (0.42 + i * 0.17), 0, TAU);
		c.stroke();
	}
	const rand = random(7707);
	const count = Math.min(240, Math.round((W * H) / 2600));
	for (let i = 0; i < count; i++) {
		const x = rand() * W;
		const y = rand() * H;
		const size = 0.35 + rand() ** 4 * 1.2;
		const a = (0.2 + rand() * 0.6) * (dark ? 1 : 0.4);
		if (dark && size > 1) {
			c.fillStyle = radial(c, x, y, 0, x, y, size * 5, [
				[0, rgba(th.star, 0.3)],
				[1, rgba(th.star, 0)]
			]);
			c.fillRect(x - size * 5, y - size * 5, size * 10, size * 10);
		}
		disc(c, x, y, size, size, 0, rgba(th.star, a));
	}
}

function drawTicks(c, L, th, ticks) {
	const seen = ticks.map((k) => ({ x: L.xAt(k.t), label: String(k.label ?? '') })).sort((a, b) => a.x - b.x);
	const line = (x, y, a) => {
		if (x < L.left || x > L.right) return;
		c.strokeStyle = rgba(th.grid, a);
		c.beginPath();
		c.moveTo(x, y);
		c.lineTo(x, L.bottom);
		c.stroke();
	};
	c.lineWidth = 0.7;
	let edge = L.left - 8;
	seen.forEach((k, i) => {
		const step = i + 1 < seen.length ? seen[i + 1].x - k.x : 0;
		const parts = step >= 60 ? 4 : step >= 28 ? 2 : 1;
		for (let j = 1; j < parts; j++) line(k.x + (step * j) / parts, L.top, 0.1);
		if (k.x < L.left || k.x > L.right) return;
		line(k.x, L.top - 11, 0.32);
		const font = `500 11px ${SERIF}`;
		const w = measure(c, k.label, font);
		const x = clamp(k.x - w / 2, L.left, Math.max(L.left, L.right - w));
		if (!k.label || x < edge + 8 || x + w > L.right + 0.01) return;
		write(c, k.label, x, 14, font, th.soft);
		edge = x + w;
	});
}

function drawSegment(c, s, th, state) {
	const { x0, x1, y0, y1, seg } = s;
	const color = seg.color;
	const lift = (state.current ? 0.16 : 0) + (state.hover ? 0.14 : 0) + (state.selected ? 0.12 : 0);
	c.fillStyle = vertical(c, y0, y1, [rgba(color, th.fill[0] + lift), rgba(color, th.fill[1] + lift)]);
	c.fillRect(x0, y0, x1 - x0, y1 - y0);
	c.fillStyle = rgba(color, 0.95);
	c.fillRect(x0, y0, x1 - x0, 1.5);
	if (x1 - x0 > 3) {
		c.fillStyle = rgba(th.edge, 0.65);
		c.fillRect(x1 - 0.8, y0, 0.8, y1 - y0);
	}
}

function drawOutline(c, s, th, state) {
	const width = state.selected ? 2.4 : state.current ? 1.7 : 1.2;
	const inset = Math.min(width / 2 + 0.4, (s.x1 - s.x0) / 2, (s.y1 - s.y0) / 2);
	c.save();
	c.strokeStyle = state.selected ? th.select : mix(s.seg.color, th.lift, state.current ? 0.5 : 0.3);
	c.lineWidth = width;
	c.shadowColor = state.selected ? th.now : rgba(s.seg.color, 1);
	c.shadowBlur = state.selected ? 14 : state.current ? 10 : 5;
	c.strokeRect(s.x0 + inset, s.y0 + inset, s.x1 - s.x0 - inset * 2, s.y1 - s.y0 - inset * 2);
	c.restore();
}

function drawNow(c, L, th, x) {
	c.save();
	c.beginPath();
	c.rect(L.left, 0, L.right - L.left + 6, L.bottom + 4);
	c.clip();
	const glow = c.createLinearGradient(x - 15, 0, x + 15, 0);
	[
		[0, 0],
		[0.5, 0.42],
		[1, 0]
	].forEach(([at, a]) => glow.addColorStop(at, rgba(th.now, a)));
	c.fillStyle = glow;
	c.fillRect(x - 15, L.top - 4, 30, L.bottom - L.top + 8);
	c.shadowColor = th.now;
	c.shadowBlur = 9;
	c.fillStyle = th.now;
	c.fillRect(x - 0.8, L.top - 5, 1.6, L.bottom - L.top + 8);
	c.beginPath();
	c.moveTo(x, L.top - 12);
	c.lineTo(x + 4.5, L.top - 7);
	c.lineTo(x, L.top - 2);
	c.lineTo(x - 4.5, L.top - 7);
	c.closePath();
	c.fill();
	c.restore();
}

function drawContent(c, s, th, dark, nowX) {
	const { x0, x1, y0, y1, seg } = s;
	const w = x1 - x0;
	const h = y1 - y0;
	if (w < 8 || h < 12) return;
	const cy = (y0 + y1) / 2 + 0.5;
	const R = Math.min(h * 0.36, 20);
	const half = R * bodyOf(seg.planet).wide;
	const size = s.minor ? 11.5 : 13;
	const labelFont = `600 ${size}px ${SERIF}`;
	const detailFont = `400 ${s.minor ? 9.5 : 10.5}px ${SERIF}`;
	const glyphFont = `${s.minor ? 13 : 16}px ${SYMBOL}`;
	const label = String(seg.label ?? '');
	const detail = String(seg.detail ?? '');
	const glyph = seg.glyph ? `${seg.glyph}\uFE0E` : ''; // text style, never emoji
	const labelW = measure(c, label, labelFont);
	const detailW = measure(c, detail, detailFont);
	const glyphW = measure(c, glyph, glyphFont);
	const pad = 7;
	const ball = half * 2;
	const fits = (inner) => inner + pad * 2 <= w;
	// Prefer whichever side of the now line leaves the words clear.
	const place = (inner, from) => {
		if (nowX === null || nowX < from - 4 || nowX > from + inner + 4) return from;
		if (nowX + 7 + inner <= x1 - 4) return nowX + 7;
		if (nowX - 7 - inner >= x0 + 4) return nowX - 7 - inner;
		return from;
	};
	c.save();
	c.beginPath();
	c.rect(x0, y0, w, h);
	c.clip();
	if (label && fits(ball + 7 + labelW)) {
		const two = detail && h >= 29 && fits(ball + 7 + Math.max(labelW, detailW));
		const x = place(ball + 7 + (two ? Math.max(labelW, detailW) : labelW), x0 + pad);
		drawPlanet(c, seg.planet, x + half, cy, R, dark);
		write(c, label, x + ball + 7, two ? cy - 6.5 : cy, labelFont, th.text);
		if (two) write(c, detail, x + ball + 7, cy + 7.5, detailFont, dark ? '#ddd3e6' : '#4d3921');
	} else if (fits(ball + (glyph ? 5 + glyphW : 0) - 6)) {
		const inner = ball + (glyph ? 5 + glyphW : 0);
		const x = place(inner, x0 + (w - inner) / 2);
		drawPlanet(c, seg.planet, x + half, cy, R, dark);
		if (glyph) write(c, glyph, x + ball + 5, cy, glyphFont, th.text);
	} else if (glyph && glyphW + 3 <= w) {
		write(c, glyph, place(glyphW, x0 + (w - glyphW) / 2), cy, glyphFont, th.text);
	}
	c.restore();
}

function drawHeaders(c, L, H, th) {
	c.fillStyle = vertical(c, 0, H, th.head);
	c.fillRect(0, 0, L.left, H);
	c.fillStyle = rgba(th.rule, 0.6);
	c.fillRect(L.left - 1, L.top - 11, 1, L.bottom - L.top + 11);
	const x = L.left < 90 ? 6 : 14;
	const width = L.left - x - 6;
	for (const { row, y0, y1 } of L.bands) {
		const h = y1 - y0;
		if (h < 10) continue;
		const cy = (y0 + y1) / 2 + 0.5;
		const two = row.sub && h >= 26;
		c.fillStyle = rgba(th.rule, 0.2);
		c.fillRect(x, y1 + 2, Math.max(0, width), 0.7);
		writeFitted(
			c,
			String(row.name ?? ''),
			x,
			two ? cy - 6 : cy,
			width,
			row.minor ? 11.5 : 13.5,
			9,
			600,
			row.minor ? th.soft : th.text
		);
		if (two) writeFitted(c, String(row.sub), x, cy + 7, width, row.minor ? 9.5 : 10.5, 8.5, 'italic 400', th.soft);
	}
}

export function tracks77(canvas, options) {
	const { dark, start, end, time, rows = [], ticks = [], hover, selected } = options;
	const W = Math.max(0, canvas.clientWidth || 0);
	const H = Math.max(0, canvas.clientHeight || 0);
	const L = layout(W, H, start, end, rows);
	const api = {
		plotLeft: L.left,
		rowAt(y) {
			return L.bands.findIndex((b) => y >= b.y0 && y < b.y1);
		},
		hit(x, y) {
			const found = L.segs.find((s) => x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1);
			return found ? found.seg.id : -1;
		},
		timeAt(x) {
			const width = L.right - L.left;
			if (width <= 0 || L.span <= 0) return start;
			return clamp(start + (clamp(x - L.left, 0, width) / width) * L.span, start, end);
		}
	};
	const dpr = globalThis.devicePixelRatio || 1;
	const bw = Math.round(W * dpr);
	const bh = Math.round(H * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	const c = canvas.getContext('2d');
	if (!c || !W || !H) return api;

	const th = dark ? THEMES.dark : THEMES.light;
	c.setTransform(dpr, 0, 0, dpr, 0, 0);
	c.clearRect(0, 0, W, H);
	c.textAlign = 'left';
	c.textBaseline = 'middle';
	drawSky(c, W, H, th, dark);
	drawTicks(c, L, th, ticks);
	const states = L.segs.map(({ seg }) => ({
		current: seg.start <= time && time < seg.end,
		hover: seg.id === hover,
		selected: seg.id === selected
	}));
	L.segs.forEach((s, i) => drawSegment(c, s, th, states[i]));
	const nowX = L.span > 0 && time >= start && time <= end ? L.xAt(time) : null;
	if (nowX !== null) drawNow(c, L, th, nowX);
	L.segs.forEach((s) => drawContent(c, s, th, dark, nowX));
	// Selected last, so its outline is never covered.
	const rank = (s) => (s.selected ? 2 : s.current ? 1 : 0);
	L.segs
		.map((s, i) => [s, states[i]])
		.filter(([, st]) => st.current || st.hover || st.selected)
		.sort((a, b) => rank(a[1]) - rank(b[1]))
		.forEach(([s, st]) => drawOutline(c, s, th, st));
	drawHeaders(c, L, H, th);
	return api;
}
