// cylinder49.mjs - a month of planetary motion on a glass time cylinder above the natal wheel.
// Calendar day d occupies the interval d-1..d of the fractional day axis (0 = start of the month).
const RAD = Math.PI / 180;
const SIZES = [1.35, 1.12, 0.8, 0.95, 0.85, 1.25, 1.08, 0.95, 0.95, 0.75];
const ELEMENTS = ['#e0704f', '#8f9a52', '#d9b54a', '#4c8fc4'];
const LEVEL_ALPHA = [0.2, 0.3, 0.55, 0.85, 1];
const LEVEL_WIDTH = [0.65, 0.75, 0.88, 1, 1.12];
const TEXT_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const GLYPH_FONT = '"Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", ' + TEXT_FONT;
const DARK = {
	bg0: '#17264f',
	bg1: '#060d20',
	ink: '#efe3c4',
	muted: '#a9a88f',
	gold: '#e9c66f',
	bright: '#fff3c9',
	disc0: '#1d2d5b',
	disc1: '#0b1430',
	edge: '#50421f',
	glass: '150,185,255',
	red: '#e77b78',
	blue: '#7db4ee'
};
const LIGHT = {
	bg0: '#fffdf6',
	bg1: '#efe4cd',
	ink: '#3d2d18',
	muted: '#7d6a4c',
	gold: '#9b6b22',
	bright: '#6d420a',
	disc0: '#fffaf0',
	disc1: '#e9dabb',
	edge: '#b9965d',
	glass: '150,105,40',
	red: '#b4443f',
	blue: '#2f6da8'
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const norm = (v) => ((v % 360) + 360) % 360;
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
// Ask for the monochrome form of symbols that also exist as emoji.
const symbol = (g) => {
	const plain = String(g ?? '').replace(/[\uFE0E\uFE0F]/g, '');
	return /[\u2600-\u27BF]$/.test(plain) ? plain + '\uFE0E' : plain;
};

// Push labels apart in screen space, keeping them off fixed obstacles and inside a boundary.
function relax(labels, gap, obstacles, confine) {
	labels.forEach((l, i) => {
		l.x += Math.cos(i * 2.4) * (1 + i * 0.2);
		l.y += Math.sin(i * 2.4) * (1 + i * 0.2);
	});
	for (let pass = 0; pass < 180; pass++) {
		for (let i = 0; i < labels.length; i++) {
			const a = labels[i];
			for (let j = i + 1; j < labels.length; j++) {
				const b = labels[j];
				const dx = b.x - a.x,
					dy = b.y - a.y,
					dist = Math.hypot(dx, dy) || 0.01;
				if (dist >= gap) continue;
				const push = (gap - dist) / 2 / dist;
				a.x -= dx * push;
				a.y -= dy * push;
				b.x += dx * push;
				b.y += dy * push;
			}
			for (const o of obstacles) {
				const dx = a.x - o.x,
					dy = a.y - o.y,
					dist = Math.hypot(dx, dy) || 0.01;
				const need = o.r + gap * 0.5;
				if (dist < need) {
					a.x += (dx / dist) * (need - dist);
					a.y += (dy / dist) * (need - dist);
				}
			}
			confine(a);
		}
	}
	return labels;
}

function segmentDistance(x, y, a, b) {
	const dx = b.x - a.x,
		dy = b.y - a.y,
		len = dx * dx + dy * dy;
	const t = len ? clamp(((x - a.x) * dx + (y - a.y) * dy) / len, 0, 1) : 0;
	return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
}

export function cylinder49(canvas, options) {
	const {
		dark = true,
		days,
		tracks,
		natal,
		asc = null,
		mc = null,
		aspects = [],
		events = [],
		glyphs,
		colors,
		signs,
		selected = -1,
		hover = -1,
		roll = 0,
		tilt = 24,
		cursor = null
	} = options;
	const W = canvas.clientWidth,
		H = canvas.clientHeight,
		ctx = canvas.getContext('2d');
	if (!ctx || !(W > 0) || !(H > 0)) return () => -1;
	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	canvas.width = Math.round(W * dpr);
	canvas.height = Math.round(H * dpr);
	ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
	ctx.clearRect(0, 0, W, H);

	// Orthographic camera. The cylinder fits the available height and keeps a left gutter for callouts.
	const C = dark ? DARK : LIGHT;
	const elevation = clamp(tilt, 15, 80) * RAD,
		s = Math.sin(elevation),
		c = Math.cos(elevation);
	const padTop = 52,
		padBottom = 24,
		gutter = clamp(W * 0.27, 78, 210),
		right = clamp(W * 0.05, 10, 40);
	const avail = Math.max(60, H - padTop - padBottom);
	const R = Math.max(12, Math.min((W - gutter - right) / 2.56, avail / (2.28 * s + 2.74 * c)));
	const outer = R * 1.28,
		lift = R * 0.34;
	const Z = Math.min(5.2 * R, (avail - 2.28 * R * s - lift * c) / c);
	const spare = avail - 2.28 * R * s - (lift + Z) * c;
	const cx = Math.min(Math.max(W / 2, gutter + outer), W - right - outer);
	const baseY = padTop + spare / 2 + R * s + (lift + Z) * c;
	const origin = isNumber(asc) ? asc : 0,
		top = lift + Z,
		left = cx - R;
	const yAt = (z) => baseY - z * c;
	const zDay = (day) => lift + (Z * clamp(day, 0, days)) / days;
	const at = (lon, r, z) => {
		const a = (180 - (lon - origin) + roll) * RAD,
			depth = Math.sin(a);
		return { x: cx + r * Math.cos(a), y: yAt(z) + r * depth * s, depth };
	};
	const sample = (track, day) => {
		const q = clamp(day, 0, days) * 4,
			i = Math.min(track.length - 2, Math.floor(q));
		return track[i] + (norm(track[i + 1] - track[i] + 180) - 180) * (q - i);
	};
	const focus = hover >= 0 && hover < 10 ? hover : selected >= 0 && selected < 10 ? selected : -1;
	const hasCursor = isNumber(cursor),
		now = hasCursor ? clamp(cursor, 0, days) : days;
	const strength = (p) => (focus < 0 || focus === p ? 1 : 0.32);

	// Drawing helpers
	const stroke = (color, width, alpha = 1) => {
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
		ctx.globalAlpha = 1;
	};
	const fill = (style, alpha = 1) => {
		ctx.globalAlpha = alpha;
		ctx.fillStyle = style;
		ctx.fill();
		ctx.globalAlpha = 1;
	};
	const trace = (points, close = false) => {
		ctx.beginPath();
		points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
		if (close) ctx.closePath();
	};
	const ring = (z, r, from = 0, to = Math.PI * 2) => {
		ctx.beginPath();
		ctx.ellipse(cx, yAt(z), r, r * s, 0, from, to);
	};
	const frontRing = (z, r = R) => ring(z, r, 0, Math.PI);
	const backRing = (z, r = R) => ring(z, r, Math.PI, Math.PI * 2);
	const disc = (x, y, r) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
	};
	const glow = (color, blur) => {
		ctx.shadowColor = color;
		ctx.shadowBlur = blur * dpr;
	};
	const noGlow = () => {
		ctx.shadowColor = 'transparent';
		ctx.shadowBlur = 0;
	};
	const arc = (from, to, r, z) => {
		const n = Math.max(2, Math.ceil(Math.abs(to - from) / 4));
		return Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, r, z));
	};
	const text = (value, x, y, size, color, { align = 'center', weight = 500, alpha = 1, font = TEXT_FONT } = {}) => {
		ctx.font = `${weight} ${size}px ${font}`;
		ctx.textAlign = align;
		ctx.textBaseline = 'middle';
		ctx.lineJoin = 'round';
		ctx.globalAlpha = alpha * 0.85;
		ctx.strokeStyle = C.bg1;
		ctx.lineWidth = 3;
		ctx.strokeText(value, x, y);
		ctx.globalAlpha = alpha;
		ctx.fillStyle = color;
		ctx.fillText(value, x, y);
		ctx.globalAlpha = 1;
	};
	const bead = (x, y, r, color, p, alpha = 1) => {
		const saturn = p === 6,
			ringPath = (from, to) => {
				ctx.beginPath();
				ctx.ellipse(x, y, r * 1.85, r * 0.6, -0.3, from, to);
			};
		if (saturn) {
			ringPath(Math.PI, Math.PI * 2);
			stroke(color, Math.max(1, r * 0.24), alpha * 0.75);
		}
		disc(x, y, r * 1.75);
		fill(color, alpha * (p === focus ? 0.3 : 0.13));
		glow(color, p === focus ? 20 : p === 0 ? 14 : 7);
		disc(x, y, r);
		fill(color, alpha);
		noGlow();
		const shade = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r);
		shade.addColorStop(0, 'rgba(255,255,255,.92)');
		shade.addColorStop(0.35, 'rgba(255,255,255,.2)');
		shade.addColorStop(0.7, 'rgba(8,10,30,.06)');
		shade.addColorStop(1, 'rgba(8,10,30,.55)');
		disc(x, y, r);
		fill(shade, alpha);
		if (saturn) {
			ringPath(0, Math.PI);
			stroke(color, Math.max(1.2, r * 0.28), alpha);
		}
	};

	// Background
	const sky = ctx.createRadialGradient(cx, H * 0.45, 0, cx, H * 0.45, Math.max(W, H) * 0.7);
	sky.addColorStop(0, C.bg0);
	sky.addColorStop(1, C.bg1);
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, W, H);

	// Natal plate: a thick tilted disc with the zodiac band around it.
	const plate = 7 * c + 2;
	ctx.beginPath();
	ctx.ellipse(cx, baseY + plate, outer, outer * s, 0, 0, Math.PI * 2);
	glow(dark ? 'rgba(0,0,0,.7)' : 'rgba(90,60,20,.35)', 16);
	fill(C.edge);
	noGlow();
	const face = ctx.createLinearGradient(cx - outer, baseY, cx + outer, baseY);
	face.addColorStop(0, C.disc1);
	face.addColorStop(0.5, C.disc0);
	face.addColorStop(1, C.disc1);
	ring(0, outer);
	fill(face);
	stroke(C.gold, 1.6, 0.95);
	const focusSign = focus < 0 ? -1 : Math.floor(norm(sample(tracks[focus], now)) / 30) % 12;
	const signSize = clamp(R * 0.13, 10, 21);
	for (let i = 0; i < 12; i++) {
		const active = i === focusSign;
		trace([...arc(i * 30, i * 30 + 30, outer, 0), ...arc(i * 30 + 30, i * 30, R * 1.04, 0)], true);
		fill(active ? C.gold : ELEMENTS[i % 4], active ? 0.45 : dark ? 0.16 : 0.2);
		stroke(C.gold, active ? 1.6 : 0.8, active ? 1 : 0.5);
		const p = at(i * 30 + 15, R * 1.16, 0);
		text(symbol(signs[i]), p.x, p.y, signSize, active ? C.bright : C.gold, { font: GLYPH_FONT });
	}
	for (let d = 0; d < 360; d += 5) {
		trace([at(d, R * 1.04, 0), at(d, R * (d % 10 ? 1.015 : 0.99), 0)]);
		stroke(C.gold, 0.7, 0.5);
	}
	ring(0, R * 0.6);
	stroke(C.gold, 0.7, 0.4);
	for (const { a, b, angle } of aspects) {
		if (!isNumber(natal[a]) || !isNumber(natal[b])) continue;
		const hard = angle === 90 || angle === 180,
			soft = angle === 60 || angle === 120;
		const linked = focus < 0 || a === focus || b === focus;
		trace([at(natal[a], R * 0.6, 0), at(natal[b], R * 0.6, 0)]);
		stroke(hard ? C.red : soft ? C.blue : C.gold, linked && focus >= 0 ? 1.8 : 1, linked ? 0.8 : 0.18);
	}
	for (const [name, lon] of [
		['AC', asc],
		['MC', mc]
	]) {
		if (!isNumber(lon)) continue;
		trace([at(lon + 180, R * 1.04, 0), at(lon, outer, 0)]);
		stroke(C.gold, 1.3, 0.75);
		const p = at(lon, outer + 11, 0);
		text(name, clamp(p.x, 11, W - 11), clamp(p.y, 8, H - 8), clamp(R * 0.075, 9, 12), C.bright, { weight: 700 });
	}
	const natalSize = clamp(R * 0.105, 11, 18),
		innerX = R * 0.88,
		innerY = Math.max(R * 0.88 * s, 14);
	const natalMarks = natal.map((lon, p) => {
		const anchor = at(lon, R * 0.96, 0),
			label = at(lon, R * 0.77, 0);
		return { p, anchor, x: label.x, y: label.y };
	});
	relax(natalMarks, natalSize * 1.12, [], (l) => {
		const over = Math.hypot((l.x - cx) / innerX, (l.y - baseY) / innerY);
		if (over > 1) {
			l.x = cx + (l.x - cx) / over;
			l.y = baseY + (l.y - baseY) / over;
		}
	});
	for (const { p, anchor, x, y } of natalMarks) {
		trace([anchor, { x, y }]);
		stroke(colors[p], 0.8, 0.45 * strength(p));
		disc(anchor.x, anchor.y, p === focus ? 4 : 2.6);
		fill(colors[p], strength(p));
		if (p === focus) glow(colors[p], 12);
		text(symbol(glyphs[p]), x, y, natalSize, colors[p], { font: GLYPH_FONT, alpha: Math.max(0.45, strength(p)) });
		noGlow();
	}

	// Planet paths, split into runs of similar depth so that the far side recedes.
	const paths = tracks.map((track) => {
		const points = [],
			runs = [];
		for (let i = 0; i <= days * 4; i++) {
			const p = at(track[i], R, zDay(i / 4)),
				d = p.depth;
			const level = d > 0.5 ? 4 : d > 0.12 ? 3 : d > -0.12 ? 2 : d > -0.5 ? 1 : 0;
			const last = runs[runs.length - 1];
			if (last && last.level === level) last.points.push(p);
			else {
				if (last) last.points.push(p);
				runs.push({ level, points: [p] });
			}
			points.push(p);
		}
		return { points, runs };
	});
	const order = tracks.map((_, p) => p).sort((a, b) => (a === focus) - (b === focus) || b - a);
	const drawPaths = (front) => {
		ctx.lineCap = 'butt';
		ctx.lineJoin = 'round';
		for (const p of order) {
			const active = p === focus,
				base = (active ? 3.2 : 2) * clamp(R / 130, 0.75, 1.2);
			for (const { level, points } of paths[p].runs) {
				if (level >= 2 !== front || points.length < 2) continue;
				const alpha = LEVEL_ALPHA[level] * strength(p),
					width = base * LEVEL_WIDTH[level];
				trace(points);
				stroke(colors[p], width * (active ? 6 : 4.5), alpha * (active ? 0.24 : 0.13));
				if (active && front) glow(colors[p], 12);
				stroke(colors[p], width, alpha);
				noGlow();
				if (front) stroke('#ffffff', width * 0.32, alpha * (dark ? 0.6 : 0.35));
			}
		}
	};

	// Glass body, far side first
	const glass = ctx.createLinearGradient(left, 0, cx + R, 0);
	for (const [stop, a] of [
		[0, 0.3],
		[0.12, 0.1],
		[0.5, 0.03],
		[0.85, 0.09],
		[1, 0.26]
	]) {
		glass.addColorStop(stop, `rgba(${C.glass},${a})`);
	}
	ctx.beginPath();
	ctx.ellipse(cx, yAt(lift), R, R * s, 0, 0, Math.PI);
	ctx.ellipse(cx, yAt(top), R, R * s, 0, Math.PI, Math.PI * 2);
	ctx.closePath();
	fill(glass);
	if (focusSign >= 0) {
		const from = focusSign * 30;
		trace([...arc(from, from + 30, R, 0), ...arc(from + 30, from, R, top)], true);
		fill(colors[focus], dark ? 0.13 : 0.15);
		stroke(colors[focus], 0.8, 0.35);
	}
	for (let d = 0; d <= days; d++) {
		backRing(zDay(d));
		stroke(C.gold, 0.5, 0.12);
	}
	events.forEach((e) => {
		backRing(zDay(e.day));
		stroke(C.gold, 1.1, 0.35);
	});
	if (hasCursor) {
		backRing(zDay(now));
		stroke(C.bright, 1.3, 0.5);
	}
	drawPaths(false);

	// Near side
	for (let d = 0; d <= days; d++) {
		frontRing(zDay(d));
		stroke(C.gold, 0.6, d % 5 ? 0.2 : 0.36);
	}
	for (const x of [left, cx + R]) {
		trace([
			{ x, y: yAt(lift) },
			{ x, y: yAt(top) }
		]);
		stroke(C.gold, 1, 0.55);
	}
	const hoverDay = hover > 100 && hover <= 100 + days ? hover - 100 : 0;
	if (hoverDay) {
		ctx.beginPath();
		ctx.ellipse(cx, yAt(zDay(hoverDay - 1)), R, R * s, 0, 0, Math.PI);
		ctx.ellipse(cx, yAt(zDay(hoverDay)), R, R * s, 0, Math.PI, 0, true);
		ctx.closePath();
		fill(C.gold, 0.25);
	}
	events.forEach((e, i) => {
		const active = hover === 10 + i;
		frontRing(zDay(e.day));
		stroke(C.gold, active ? 8 : 5, active ? 0.3 : 0.14);
		glow(C.gold, active ? 14 : 6);
		stroke(C.gold, active ? 2.6 : 1.6, 0.95);
		noGlow();
	});
	drawPaths(true);
	const beadBase = clamp(R * 0.055, 4.5, 9.5),
		cursorBeads = [];
	if (hasCursor) {
		frontRing(zDay(now));
		stroke(C.bright, 7, 0.2);
		glow(C.gold, 16);
		stroke(C.bright, 2.2);
		noGlow();
		tracks.forEach((track, p) => cursorBeads.push({ p, ...at(sample(track, now), R, zDay(now)) }));
		cursorBeads.sort((a, b) => a.depth - b.depth);
		for (const b of cursorBeads) {
			bead(b.x, b.y, beadBase * 0.62 * SIZES[b.p], colors[b.p], b.p, strength(b.p) * (b.depth < 0 ? 0.55 : 1));
		}
	}

	// Luminous top rim, planets and their spaced glyphs
	ring(top, R);
	fill(`rgba(${C.glass},.12)`);
	glow(C.gold, 12);
	stroke(C.gold, 2.2);
	noGlow();
	ring(top, R * 0.94);
	stroke(C.gold, 0.7, 0.45);
	for (let i = 0; i < 12; i++) {
		trace([at(i * 30, R, top), at(i * 30, R * 0.94, top)]);
		stroke(C.gold, 1, 0.7);
	}
	const beads = tracks.map((track, p) => ({ p, r: beadBase * SIZES[p], ...at(sample(track, days), R, top) }));
	const glyphSize = clamp(R * 0.115, 13, 21);
	const topMarks = beads.map((b) => ({ p: b.p, anchor: b, x: b.x, y: b.y - b.r - glyphSize }));
	relax(topMarks, glyphSize * 1.25, beads, (l) => {
		l.x = clamp(l.x, glyphSize * 0.7, W - glyphSize * 0.7);
		l.y = clamp(l.y, glyphSize * 0.7, H - glyphSize);
	});
	for (const m of topMarks) {
		trace([m.anchor, m]);
		stroke(colors[m.p], 0.9, 0.55 * strength(m.p));
	}
	for (const b of [...beads].sort((a, z) => a.depth - z.depth)) {
		bead(b.x, b.y, b.r * (b.p === focus ? 1.2 : 1), colors[b.p], b.p, Math.max(0.5, strength(b.p)));
	}
	for (const m of topMarks) {
		if (m.p === focus) glow(colors[m.p], 14);
		text(symbol(glyphs[m.p]), m.x, m.y, glyphSize * (m.p === focus ? 1.2 : 1), colors[m.p], {
			font: GLYPH_FONT,
			weight: 600,
			alpha: Math.max(0.55, strength(m.p))
		});
		noGlow();
	}

	// Day scale. Numbers next to an event hoop give way to its callout.
	const dayPx = (Z * c) / days,
		step = [1, 2, 5, 10].find((n) => n * dayPx >= 11) ?? 15;
	const eventY = events.map((e) => yAt(zDay(e.day)));
	const cursorY = hasCursor ? yAt(zDay(now)) : -99;
	for (let d = 0; d <= days; d++) {
		const y = yAt(zDay(d));
		trace([
			{ x: left - (d % 5 ? 4 : 7), y },
			{ x: left, y }
		]);
		stroke(C.gold, 0.8, 0.6);
	}
	for (let d = 1; d <= days; d++) {
		const y = yAt(zDay(d - 0.5)),
			hot = d === hoverDay;
		if (!hot && ((d !== 1 && d % step) || Math.abs(y - cursorY) < 13 || eventY.some((v) => Math.abs(v - y) < 7)))
			continue;
		text(String(d), left - 11, y, hot ? 11 : 9, hot ? C.bright : C.muted, {
			align: 'right',
			weight: hot ? 700 : 500
		});
	}

	// Event callouts, stacked without overlap
	const calloutX = left - 34,
		maxWidth = clamp(calloutX - 5, 20, 170),
		size = W < 420 ? 9 : W < 700 ? 11 : 12;
	const fit = (value) => {
		if (ctx.measureText(value).width <= maxWidth) return value;
		const chars = Array.from(value);
		while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > maxWidth) chars.pop();
		return chars.join('').trimEnd() + '…';
	};
	ctx.font = `600 ${size}px ${TEXT_FONT}`;
	const callouts = events
		.map((e, i) => {
			const label = String(e.label ?? '');
			const parts = ctx.measureText(label).width <= maxWidth ? [label] : label.split(/\s*·\s*/).filter(Boolean);
			const lines = parts.map(fit),
				width = Math.max(0, ...lines.map((l) => ctx.measureText(l).width));
			return { i, lines, width, y: eventY[i], h: lines.length * size * 1.2 + 5 };
		})
		.sort((a, b) => a.y - b.y || a.i - b.i);
	callouts.forEach((e, n) => {
		const prev = callouts[n - 1];
		e.y = Math.max(e.y, prev ? prev.y + (prev.h + e.h) / 2 : e.h / 2 + 4);
	});
	for (let n = callouts.length - 1; n >= 0; n--) {
		const e = callouts[n],
			next = callouts[n + 1];
		e.y = Math.min(e.y, next ? next.y - (next.h + e.h) / 2 : Math.max(yAt(lift) + 6, e.h));
	}
	for (const e of callouts) {
		const active = hover === 10 + e.i,
			y = eventY[e.i];
		trace([
			{ x: calloutX + 4, y: e.y },
			{ x: calloutX + 11, y },
			{ x: left, y }
		]);
		stroke(C.gold, active ? 1.8 : 1, active ? 1 : 0.7);
		trace(
			[
				{ x: left - 3.5, y },
				{ x: left, y: y - 3.5 },
				{ x: left + 3.5, y },
				{ x: left, y: y + 3.5 }
			],
			true
		);
		fill(C.gold);
		e.lines.forEach((line, n) => {
			const lineY = e.y + (n - (e.lines.length - 1) / 2) * size * 1.2;
			text(line, calloutX, lineY, size, active ? C.bright : n ? C.ink : C.gold, { align: 'right', weight: 600 });
		});
	}
	if (hasCursor) {
		ctx.beginPath();
		ctx.rect(left - 27, cursorY - 8, 20, 16);
		glow(C.gold, 10);
		fill(C.gold);
		noGlow();
		ctx.font = `700 10px ${TEXT_FONT}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = dark ? '#111a35' : '#fffaf0';
		ctx.fillText(String(clamp(Math.floor(now) + 1, 1, days)), left - 17, cursorY);
	}

	const targets = [
		...topMarks.map((m) => ({ p: m.p, x: m.x, y: m.y, reach: 18 })),
		...beads.map((b) => ({ p: b.p, x: b.x, y: b.y, reach: 14 })),
		...natalMarks.map((m) => ({ p: m.p, x: m.x, y: m.y, reach: 12 })),
		...cursorBeads.map((b) => ({ p: b.p, x: b.x, y: b.y, reach: 9 }))
	];

	return function hit(x, y) {
		if (!isNumber(x) || !isNumber(y) || x < 0 || y < 0 || x > W || y > H) return -1;
		let best = -1,
			nearest = Infinity;
		for (const t of targets) {
			const d = Math.hypot(x - t.x, y - t.y);
			if (d <= t.reach && d < nearest) {
				nearest = d;
				best = t.p;
			}
		}
		if (best >= 0) return best;
		for (const e of callouts) {
			const d = Math.abs(y - e.y);
			if (x >= calloutX - e.width - 6 && x <= calloutX + 6 && d <= e.h / 2 + 4 && d < nearest) {
				nearest = d;
				best = 10 + e.i;
			}
		}
		if (best >= 0) return best;
		nearest = 6;
		paths.forEach(({ points }, p) => {
			for (let i = 1; i < points.length; i++) {
				if (points[i].depth < -0.12) continue;
				const d = segmentDistance(x, y, points[i - 1], points[i]);
				if (d < nearest) {
					nearest = d;
					best = p;
				}
			}
		});
		if (best >= 0) return best;
		const across = (x - cx) / R;
		if (across > 1 || x < left - 32) return -1;
		// Undo the curve of the near wall; the scale beside it is level with the hoop edge.
		const level = across < -1 ? y : y - Math.sqrt(1 - across * across) * R * s;
		if (across >= -1) {
			nearest = 3;
			eventY.forEach((v, i) => {
				const d = Math.abs(level - v);
				if (d < nearest) {
					nearest = d;
					best = 10 + i;
				}
			});
			if (best >= 0) return best;
		}
		const day = ((yAt(lift) - level) / (Z * c)) * days;
		return day < 0 || day > days ? -1 : 100 + clamp(Math.floor(day + 1e-9) + 1, 1, days);
	};
}
