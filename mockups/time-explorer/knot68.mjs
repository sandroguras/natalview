// knot68.mjs
const TAU = Math.PI * 2;
const EYE = 5; // camera distance in torus units
const REACH = 1.62; // projected radius that always contains the ribbon
const HALF = 0.115; // half the ribbon width
const STEP = 4; // curve samples per depth-sorted piece
const FONT = 'system-ui, "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", sans-serif';
const JOINED =
	/[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Thai}]/u;
const memory = new WeakMap();

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const near = (d) => clamp((d + 1.5) / 3, 0, 1);
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(clamp(v, 0, 255))).join(',')},${clamp(a, 0, 1).toFixed(3)})`;
const textGlyph = (g) => String(g).replace(/[\uFE0E\uFE0F]/g, '') + '\uFE0E';

function rgb(hex) {
	let h = String(hex).replace('#', '');
	if (h.length < 6) h = [...h.slice(0, 3)].map((c) => c + c).join('');
	const n = parseInt(h.slice(0, 6), 16);
	return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [201, 164, 92];
}

const unit = (v) => {
	const m = Math.hypot(...v) || 1;
	return v.map((c) => c / m);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function segmentDistance(x, y, a, b) {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
	return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
}

function curveDistance(x, y, pts) {
	let best = Infinity;
	for (let i = 1; i < pts.length; i++) best = Math.min(best, segmentDistance(x, y, pts[i - 1], pts[i]));
	return best;
}

function inside(x, y, poly) {
	let odd = false;
	for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
		const a = poly[i];
		const b = poly[j];
		if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) odd = !odd;
	}
	return odd;
}

function crosses(a, b, c, d) {
	const side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
	return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/** Camera used by the renderer. Larger d is closer to the viewer. */
export function view68(w, h, roll, tilt) {
	const size = Math.min(w, h);
	const r = (roll * Math.PI) / 180;
	const e = (clamp(tilt, 15, 85) * Math.PI) / 180;
	const [cr, sr, ce, se] = [Math.cos(r), Math.sin(r), Math.cos(e), Math.sin(e)];
	const scale = (size / 2 - clamp(size * 0.035, 6, 22)) / REACH;
	const turn = ([x, y, z]) => {
		const back = x * sr + y * cr;
		return [x * cr - y * sr, back * se + z * ce, z * se - back * ce];
	};
	const project = (p) => {
		const [right, up, d] = turn(p);
		const s = EYE / (EYE - d);
		return { x: w / 2 + right * s * scale, y: h / 2 - up * s * scale, d, s };
	};
	return { project, turn, scale };
}

function buildRibbon(bands, view) {
	const light = unit([-0.4, 0.65, 0.65]);
	return bands.map((band, i) => {
		const p = band.points;
		const n = p.length;
		const before = bands[(i + bands.length - 1) % bands.length].points;
		const after = bands[(i + 1) % bands.length].points;
		const out = { mid: [], left: [], right: [], sheen: [] };
		for (let k = 0; k < n; k++) {
			const a = k ? p[k - 1] : before[before.length - 2];
			const b = k < n - 1 ? p[k + 1] : after[1];
			const [x, y, z] = p[k];
			const rho = Math.hypot(x, y) || 1;
			const normal = unit([x - x / rho, y - y / rho, z]);
			const across = unit(cross(unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), normal));
			const lift = 0.028 * Math.sin((k / (n - 1)) * TAU * 2); // a gentle billow in the silk
			const rim = (side) =>
				view.project(p[k].map((v, c) => v + across[c] * HALF * side + normal[c] * lift * side));
			const facing = view.turn(normal).reduce((sum, v, c) => sum + v * light[c], 0);
			out.mid.push(view.project(p[k]));
			out.left.push(rim(-1));
			out.right.push(rim(1));
			out.sheen.push(Math.abs(facing) ** 5);
		}
		return out;
	});
}

function cutPieces(ribbon) {
	const pieces = [];
	ribbon.forEach((r, i) => {
		const last = r.mid.length - 1;
		for (let k = 0; k < last; k += STEP) {
			const end = Math.min(k + STEP, last);
			const [mid, left, right] = [r.mid, r.left, r.right].map((a) => a.slice(k, end + 1));
			const poly = [...left, ...[...right].reverse()];
			const c = mid[mid.length >> 1];
			pieces.push({
				kind: 0,
				i,
				k,
				end,
				last,
				mid,
				left,
				right,
				poly,
				c,
				d: mid.reduce((s, q) => s + q.d, 0) / mid.length,
				sheen: r.sheen[(k + end) >> 1],
				reach: Math.max(...poly.map((q) => Math.hypot(q.x - c.x, q.y - c.y)))
			});
		}
	});
	return pieces;
}

function cutHoops(hoops, view, shown) {
	const pieces = [];
	hoops.forEach((hoop, i) => {
		if (!shown(i)) return;
		const pts = hoop.points.map(view.project);
		for (let k = 0; k < pts.length - 1; k += STEP) {
			const mid = pts.slice(k, k + STEP + 1);
			pieces.push({ kind: 1, i, mid, d: mid.reduce((s, q) => s + q.d, 0) / mid.length });
		}
	});
	return pieces;
}

function layoutLabel(ctx, line, text, t) {
	const parts = JOINED.test(text)
		? [text]
		: [...text].reduce((all, c) => {
				if (all.length && /[\p{M}\uFE0E]/u.test(c)) all[all.length - 1] += c;
				else all.push(c);
				return all;
			}, []);
	const widths = parts.map((c) => ctx.measureText(c).width);
	const width = widths.reduce((a, b) => a + b, 0);
	const sums = [0];
	for (let k = 1; k < line.length; k++) {
		sums.push(sums[k - 1] + Math.hypot(line[k].x - line[k - 1].x, line[k].y - line[k - 1].y));
	}
	const total = sums[sums.length - 1];
	const at = (s) => {
		let k = 1;
		while (k < line.length - 1 && sums[k] < s) k++;
		const a = line[k - 1];
		const b = line[k];
		const f = (s - sums[k - 1]) / (sums[k] - sums[k - 1] || 1);
		return {
			x: lerp(a.x, b.x, f),
			y: lerp(a.y, b.y, f),
			d: lerp(a.d, b.d, clamp(f, 0, 1)),
			a: Math.atan2(b.y - a.y, b.x - a.x)
		};
	};
	const room = Math.max(0, total - width - 8);
	const centre = total / 2 + (t - 0.5) * room;
	const middle = at(centre);
	const flip = Math.cos(middle.a) < 0;
	let run = -width / 2;
	const chars = parts.map((text, k) => {
		const s = run + widths[k] / 2;
		run += widths[k];
		const q = at(centre + (flip ? -s : s));
		return { ...q, text, a: q.a + (flip ? Math.PI : 0) };
	});
	const swing = chars[chars.length - 1].a - chars[0].a;
	const bend = Math.abs(Math.atan2(Math.sin(swing), Math.cos(swing)));
	return { chars, middle, bend, tight: total < width + 8 };
}

function placeLabels(ctx, ribbon, texts, pieces, fs, w, h, previous) {
	const placed = [];
	ribbon.forEach((r, i) => {
		let best;
		for (let step = 0; step <= 8; step++) {
			const label = layoutLabel(ctx, r.mid, texts[i], step / 8);
			const { x, y, d, a } = label.middle;
			let score = d - label.bend * 0.6 - Math.abs(Math.sin(a)) * 0.3 - Math.abs(step - 4) * 0.03;
			if (label.tight) score -= 1;
			if (previous[i] === step) score += 0.15;
			for (const q of pieces) {
				if (q.i === i || q.d < d + 0.1 || Math.hypot(q.c.x - x, q.c.y - y) > q.reach) continue;
				if (inside(x, y, q.poly)) score -= 0.9;
			}
			for (const c of label.chars) {
				if (c.x < fs || c.y < fs || c.x > w - fs || c.y > h - fs) score -= 0.5;
				if (placed.some((o) => o.chars.some((e) => Math.hypot(e.x - c.x, e.y - c.y) < fs * 1.1))) score -= 0.4;
			}
			if (!best || score > best.score) best = { ...label, score, step, i };
		}
		placed.push(best);
	});
	return placed;
}

function placeBadges(anchors, labels, r, w, h, previous) {
	const placed = [];
	const gap = r * 2 + 5;
	const edge = r + 5;
	const letters = labels.flatMap((l) => l.chars);
	anchors.forEach((a, i) => {
		let best;
		const consider = (x, y, key, base) => {
			if (x < edge || y < edge || x > w - edge || y > h - edge) return;
			const spot = { x, y };
			let cost = base - (previous[i] === key ? 9 : 0);
			for (const b of placed) {
				if (Math.hypot(b.x - x, b.y - y) < gap) return;
				if (segmentDistance(b.x, b.y, a, spot) < r + 2) cost += 60;
				if (segmentDistance(x, y, b.anchor, b) < r + 2) cost += 60;
				if (crosses(a, spot, b.anchor, b)) cost += 40;
			}
			anchors.forEach((q, j) => {
				if (j !== i && Math.hypot(q.x - x, q.y - y) < r + 4) cost += 18;
			});
			for (const c of letters) if (Math.hypot(c.x - x, c.y - y) < r + 6) cost += 10;
			if (!best || cost < best.cost) best = { x, y, key, cost, anchor: a };
		};
		const outward = Math.atan2(a.y - h / 2, a.x - w / 2);
		for (let ring = 0; ring < 7; ring++) {
			const reach = r * (1.7 + ring * 0.95);
			for (let k = 0; k < 16; k++) {
				const turn = ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU) / 16;
				consider(
					a.x + Math.cos(outward + turn) * reach,
					a.y + Math.sin(outward + turn) * reach,
					ring * 16 + k,
					reach * 0.9 + Math.abs(turn) * 6
				);
			}
		}
		if (!best) {
			for (let y = edge; y <= h - edge; y += 6) {
				for (let x = edge; x <= w - edge; x += 6) consider(x, y, -1, Math.hypot(x - a.x, y - a.y));
			}
		}
		placed.push(best ?? { x: clamp(a.x, edge, w - edge), y: clamp(a.y, edge, h - edge), key: -1, anchor: a });
	});
	return placed;
}

function trace(ctx, pts) {
	ctx.beginPath();
	pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

function stroke(ctx, pts, color, width) {
	trace(ctx, pts);
	ctx.strokeStyle = color;
	ctx.lineWidth = width;
	ctx.stroke();
}

function disc(ctx, x, y, r, fill, line, width = 1) {
	ctx.beginPath();
	ctx.arc(x, y, r, 0, TAU);
	if (fill) {
		ctx.fillStyle = fill;
		ctx.fill();
	}
	if (line) {
		ctx.strokeStyle = line;
		ctx.lineWidth = width;
		ctx.stroke();
	}
}

function paintSky(ctx, w, h, dark, ink) {
	const size = Math.min(w, h);
	const sky = ctx.createRadialGradient(w / 2, h * 0.46, 0, w / 2, h / 2, Math.hypot(w, h) * 0.56);
	const stops = dark ? ['#182650', '#0b1430', '#050916'] : ['#fffdf6', '#f6eedc', '#e6d6b8'];
	stops.forEach((c, i) => sky.addColorStop(i / 2, c));
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, w, h);
	let seed = 6803;
	const random = () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	const count = Math.round(clamp((w * h) / 2600, 30, 260));
	for (let i = 0; i < count; i++) {
		const [x, y, m] = [random() * w, random() * h, random() ** 4];
		disc(ctx, x, y, 0.35 + m * 1.1, css(i % 5 ? ink.pale : ink.gold, dark ? 0.2 + m * 0.7 : 0.08 + m * 0.2));
	}
	for (const f of [0.475, 0.485]) disc(ctx, w / 2, h / 2, size * f, null, css(ink.gold, dark ? 0.1 : 0.2), 0.6);
}

function paintRibbon(ctx, q, color, ink, state, scale) {
	const n = near(q.d);
	const { chosen, hovered, kin, quiet, dark } = state;
	const alpha = lerp(0.4, dark ? 0.84 : 0.8, n) * (quiet ? 0.68 : 1);
	const base = mix(ink.back, color, lerp(0.45, chosen ? 0.95 : 0.78, n));
	const half = q.mid.length >> 1;
	const [l, r] = [q.left[half], q.right[half]];
	trace(ctx, q.poly);
	ctx.closePath();
	if (Math.hypot(l.x - r.x, l.y - r.y) < 1) ctx.fillStyle = css(base, alpha);
	else {
		const silk = ctx.createLinearGradient(l.x, l.y, r.x, r.y);
		const shine = mix(base, ink.sheen, 0.12 + q.sheen * 0.6 + (chosen ? 0.12 : 0));
		silk.addColorStop(0, css(base, alpha));
		silk.addColorStop(0.4, css(shine, alpha * 0.94));
		silk.addColorStop(0.62, css(mix(base, shine, 0.4), alpha * 0.8));
		silk.addColorStop(1, css(mix(base, ink.back, 0.32), alpha));
		ctx.fillStyle = silk;
	}
	ctx.fill();

	const strand = (f) => q.left.map((a, k) => ({ x: lerp(a.x, q.right[k].x, f), y: lerp(a.y, q.right[k].y, f) }));
	const thin = clamp(scale / 170, 0.55, 1.3);
	for (const f of [0.26, 0.42, 0.58, 0.74]) stroke(ctx, strand(f), css(ink.sheen, 0.05 + q.sheen * 0.2 * n), 0.5);
	stroke(ctx, [q.left[0], q.right[0]], css(ink.sheen, 0.06 + n * 0.06), 0.5);
	for (const f of [0.1, 0.9]) stroke(ctx, strand(f), css(color, lerp(0.35, 0.95, n)), thin);
	for (const rim of [q.left, q.right]) {
		if (chosen) stroke(ctx, rim, css(ink.gold, 0.24), 8 * thin);
		stroke(ctx, rim, css(color, (kin ? 0.42 : 0.2) * lerp(0.5, 1, n)), 4 * thin);
		stroke(ctx, rim, css(chosen ? ink.bright : ink.gold, lerp(0.35, 1, n)), (chosen ? 2.3 : 0.95) * thin);
		if (hovered) {
			ctx.setLineDash([4, 3]);
			stroke(ctx, rim, css(ink.pale, 0.95), 1.7);
			ctx.setLineDash([]);
		}
	}
	const five = q.last / 6; // samples per five degrees
	for (let k = q.k; k < q.end; k++) {
		if (k % five) continue;
		const a = q.left[k - q.k];
		const b = q.right[k - q.k];
		const length = k === 0 ? 1 : k % (five * 2) ? 0.2 : 0.34;
		stroke(
			ctx,
			[a, { x: lerp(a.x, b.x, length), y: lerp(a.y, b.y, length) }],
			css(ink.gold, lerp(0.3, 0.9, n)),
			k ? 0.8 : 1.5
		);
	}
}

function paintHoop(ctx, q, color, ink, chosen, hovered) {
	const n = near(q.d);
	if (chosen) stroke(ctx, q.mid, css(color, 0.25), 9);
	if (hovered && !chosen) ctx.setLineDash([5, 3]);
	stroke(
		ctx,
		q.mid,
		css(color, chosen || hovered ? lerp(0.6, 1, n) : lerp(0.2, 0.62, n)),
		chosen ? 3 : hovered ? 2.2 : 1
	);
	ctx.setLineDash([]);
	if (chosen) stroke(ctx, q.mid, css(ink.bright, lerp(0.4, 0.95, n)), 1);
}

function paintLabel(ctx, label, color, ink, active, font) {
	ctx.font = font;
	ctx.lineJoin = 'round';
	for (const pass of [0, 1]) {
		for (const c of label.chars) {
			ctx.save();
			ctx.translate(c.x, c.y);
			ctx.rotate(c.a);
			if (pass) {
				ctx.fillStyle = css(active ? ink.bright : mix(ink.text, color, 0.12), lerp(0.62, 1, near(c.d)));
				ctx.fillText(c.text, 0, 0);
			} else {
				ctx.strokeStyle = css(ink.back, 0.82);
				ctx.lineWidth = 3.4;
				ctx.strokeText(c.text, 0, 0);
			}
			ctx.restore();
		}
	}
}

function paintBadge(ctx, b, planet, r, color, ink, chosen, hovered, dark) {
	const a = b.anchor;
	const span = Math.hypot(b.x - a.x, b.y - a.y) || 1;
	const rim = { x: b.x - ((b.x - a.x) / span) * r, y: b.y - ((b.y - a.y) / span) * r };
	stroke(ctx, [a, rim], css(ink.back, 0.6), 3);
	stroke(ctx, [a, rim], css(chosen ? ink.bright : mix(color, ink.gold, 0.4), 0.95), chosen ? 1.7 : 0.9);
	disc(ctx, a.x, a.y, chosen ? 4.2 : 2.9, css(color), css(ink.bright), 1);
	const glow = ctx.createRadialGradient(b.x, b.y, r * 0.6, b.x, b.y, r * (chosen ? 2.3 : 1.7));
	glow.addColorStop(0, css(color, (dark ? 0.45 : 0.3) + (chosen ? 0.25 : 0)));
	glow.addColorStop(1, css(color, 0));
	disc(ctx, b.x, b.y, r * (chosen ? 2.3 : 1.7), glow);
	disc(
		ctx,
		b.x,
		b.y,
		r,
		css(chosen ? color : mix(ink.back, color, dark ? 0.16 : 0.08)),
		css(chosen ? ink.bright : color),
		chosen ? 2.2 : 1.3
	);
	if (chosen) disc(ctx, b.x, b.y, r + 3.2, null, css(ink.gold), 1.2);
	else disc(ctx, b.x, b.y, r - 2.4, null, css(ink.gold, 0.4), 0.6);
	if (hovered) {
		ctx.setLineDash([3, 3]);
		disc(ctx, b.x, b.y, r + 4.2, null, css(ink.pale), 1.6);
		ctx.setLineDash([]);
	}
	const bright = color[0] * 0.3 + color[1] * 0.59 + color[2] * 0.11 > 140;
	ctx.font = `600 ${(r * 1.25).toFixed(1)}px ${FONT}`;
	ctx.fillStyle = chosen ? (bright ? '#0a1024' : '#fffdf5') : css(ink.text);
	ctx.fillText(textGlyph(planet.glyph), b.x, b.y + r * 0.05);
}

function paintHoopName(ctx, hoop, view, color, ink, w, h, fs, badges, r, labels) {
	ctx.font = `600 ${fs}px ${FONT}`;
	const half = ctx.measureText(hoop.name).width / 2 + 5;
	const candidates = hoop.points
		.map(view.project)
		.sort((a, b) => Math.hypot(b.x - w / 2, b.y - h / 2) - Math.hypot(a.x - w / 2, a.y - h / 2));
	let x, y;
	for (const far of candidates) {
		const angle = Math.atan2(far.y - h / 2, far.x - w / 2);
		x = clamp(far.x + Math.cos(angle) * 16, Math.min(half, w / 2), Math.max(w - half, w / 2));
		y = clamp(far.y + Math.sin(angle) * 16, fs, h - fs);
		const near = (b, gap) => Math.abs(x - b.x) < half + gap && Math.abs(y - b.y) < fs + gap;
		if (!badges.some((b) => near(b, r + 4)) && !labels.some((l) => l.chars.some((c) => near(c, fs / 2)))) break;
		if (far === candidates.at(-1)) return;
	}
	ctx.strokeStyle = css(ink.back, 0.9);
	ctx.lineWidth = 4;
	ctx.strokeText(hoop.name, x, y);
	ctx.fillStyle = css(mix(color, ink.text, 0.3));
	ctx.fillText(hoop.name, x, y);
}

export function knot68(canvas, options) {
	const { dark = true, roll = 0, tilt = 40, bands, hoops, planets, guides = false } = options;
	const selected = options.selected ?? -1;
	const hover = options.hover ?? -1;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(w > 0) || !(h > 0)) return () => -1;

	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const [bw, bh] = [Math.round(w * dpr), Math.round(h * dpr)];
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;

	const size = Math.min(w, h);
	const ink = dark
		? {
				back: [8, 14, 34],
				gold: [224, 184, 102],
				bright: [255, 233, 170],
				pale: [244, 247, 255],
				sheen: [255, 247, 226],
				text: [250, 246, 234]
			}
		: {
				back: [251, 245, 231],
				gold: [158, 108, 44],
				bright: [112, 66, 14],
				pale: [48, 40, 58],
				sheen: [255, 255, 250],
				text: [58, 40, 24]
			};
	const tone = (hex) => (dark ? mix(rgb(hex), [255, 255, 255], 0.08) : mix(rgb(hex), [70, 42, 18], 0.22));
	const colors = [bands, hoops, planets].map((list) => list.map((o) => tone(o.color)));
	const view = view68(w, h, roll, tilt);
	const ribbon = buildRibbon(bands, view);
	const cloth = cutPieces(ribbon);
	const rings = cutHoops(hoops, view, (i) => guides || selected === 22 + i || hover === 22 + i);
	const old = memory.get(canvas);
	const past = old?.w === w && old?.h === h ? old : { labels: [], badges: [] };

	ctx.save();
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.clearRect(0, 0, w, h);
	ctx.globalAlpha = 1;
	ctx.setLineDash([]);
	ctx.lineCap = 'butt';
	ctx.lineJoin = 'round';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	paintSky(ctx, w, h, dark, ink);

	// A wide, soft halo below the cloth.
	ctx.globalCompositeOperation = dark ? 'lighter' : 'multiply';
	ribbon.forEach((r, i) => {
		const strong = selected === i ? 2.2 : 1;
		for (const [width, alpha] of [
			[0.62, 0.028],
			[0.42, 0.045],
			[0.3, 0.06]
		]) {
			stroke(ctx, r.mid, css(colors[0][i], alpha * strong), width * view.scale);
		}
	});
	ctx.globalCompositeOperation = 'source-over';

	const kin = selected >= 12 && selected < 22 ? planets[selected - 12]?.sign : -1;
	const focus = selected >= 0 && selected < 12 ? selected : kin;
	for (const q of [...cloth, ...rings].sort((a, b) => a.d - b.d)) {
		if (q.kind) paintHoop(ctx, q, colors[1][q.i], ink, selected === 22 + q.i, hover === 22 + q.i);
		else {
			paintRibbon(
				ctx,
				q,
				colors[0][q.i],
				ink,
				{
					dark,
					chosen: selected === q.i,
					hovered: hover === q.i,
					kin: kin === q.i,
					quiet: focus >= 0 && focus !== q.i
				},
				view.scale
			);
		}
	}

	// Placement ignores selection and hover, so nothing moves under the pointer.
	const compact = size < 340;
	const fs = compact ? 12 : clamp(size * 0.021, 10, 15);
	const font = `600 ${fs}px ${FONT}`;
	const full = bands.map((b) => `${textGlyph(b.glyph)} ${b.name}`);
	ctx.font = font;
	const labels = placeLabels(
		ctx,
		ribbon,
		compact ? bands.map((b) => textGlyph(b.glyph)) : full,
		cloth,
		fs,
		w,
		h,
		past.labels
	);
	const r = clamp(size * 0.026, 10, 17);
	const badges = placeBadges(
		planets.map((p) => view.project(p.point)),
		labels,
		r,
		w,
		h,
		past.badges
	);
	memory.set(canvas, { w, h, labels: labels.map((l) => l.step), badges: badges.map((b) => b.key) });

	const last = (a, b) => Number(a === hover) - Number(b === hover) || Number(a === selected) - Number(b === selected);
	[...labels]
		.sort((a, b) => last(a.i, b.i))
		.forEach((label) => {
			const active = label.i === selected || label.i === hover || label.i === kin;
			ctx.font = font;
			const shown =
				compact && active ? layoutLabel(ctx, ribbon[label.i].mid, full[label.i], label.step / 8) : label;
			paintLabel(ctx, shown, colors[0][label.i], ink, active, font);
		});
	hoops.forEach((hoop, i) => {
		if (selected === 22 + i || hover === 22 + i)
			paintHoopName(ctx, hoop, view, colors[1][i], ink, w, h, Math.max(fs, 11), badges, r, labels);
	});
	planets
		.map((_, i) => i)
		.sort((a, b) => last(a + 12, b + 12))
		.forEach((i) => {
			paintBadge(ctx, badges[i], planets[i], r, colors[2][i], ink, selected === 12 + i, hover === 12 + i, dark);
		});
	ctx.restore();

	return function hit(x, y) {
		if (!(x >= 0 && y >= 0 && x <= w && y <= h)) return -1;
		const nearest = (points, reach) => {
			let found = -1;
			let best = reach;
			points.forEach((p, i) => {
				const distance = Math.hypot(p.x - x, p.y - y);
				if (distance <= best) [best, found] = [distance, i];
			});
			return found;
		};
		let planet = nearest(badges, r + 5);
		if (planet < 0)
			planet = nearest(
				badges.map((b) => b.anchor),
				5
			);
		if (planet >= 0) return 12 + planet;
		for (const l of labels) if (l.chars.some((c) => Math.hypot(c.x - x, c.y - y) < fs * 0.6)) return l.i;
		let band = null;
		for (const q of cloth) {
			if ((band && q.d <= band.d) || Math.hypot(q.c.x - x, q.c.y - y) > q.reach + 5) continue;
			if (inside(x, y, q.poly) || curveDistance(x, y, q.mid) < 4) band = q;
		}
		let ring = null;
		for (const q of rings) {
			const distance = curveDistance(x, y, q.mid);
			if (distance <= 8 && (!ring || distance < ring.distance)) ring = { i: q.i, d: q.d, distance };
		}
		if (ring && (!band || (ring.distance <= 3 && ring.d >= band.d - 0.12))) return 22 + ring.i;
		return band ? band.i : -1;
	};
}
