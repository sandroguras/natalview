// clock43.mjs
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const norm = (d) => ((d % 360) + 360) % 360;
const SERIF = "Georgia, 'Times New Roman', serif";
const SYMBOL = "'Apple Symbols', 'Segoe UI Symbol', 'Noto Sans Symbols 2', 'Noto Sans Symbols', Georgia, serif";

/** 0° Aries is at the left, and longitude runs down through Taurus (counterclockwise). */
export const angle43 = (lon) => Math.PI - lon * RAD;

export function point43(cx, cy, r, lon) {
	const a = angle43(lon);
	return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

/** Move crowded badges the least total squared distance that leaves `sep` degrees between them. */
export function spread43(lons, sep) {
	const n = lons.length;
	if (!n) return [];
	const at = lons.map(norm);
	const order = at.map((_, i) => i).sort((a, b) => at[a] - at[b] || a - b);
	let cut = n - 1;
	let widest = -1;
	for (let k = 0; k < n; k++) {
		const next = k === n - 1 ? at[order[0]] + 360 : at[order[k + 1]];
		const gap = next - at[order[k]];
		if (gap > widest) [widest, cut] = [gap, k];
	}
	// Open the circle at its widest gap, then pool neighbours that are too close.
	const seq = order.map((_, k) => order[(cut + 1 + k) % n]);
	const start = at[seq[0]];
	const blocks = [];
	seq.forEach((id, k) => {
		blocks.push({ sum: start + norm(at[id] - start) - k * sep, count: 1 });
		while (blocks.length > 1) {
			const b = blocks[blocks.length - 1];
			const a = blocks[blocks.length - 2];
			if (a.sum / a.count <= b.sum / b.count) break;
			a.sum += b.sum;
			a.count += b.count;
			blocks.pop();
		}
	});
	const out = new Array(n);
	let k = 0;
	for (const b of blocks) {
		for (let j = 0; j < b.count; j++, k++) out[seq[k]] = norm(b.sum / b.count + k * sep);
	}
	return out;
}

/** Shared by drawing and hit testing. Tips are exact; only badges may be moved aside. */
export function layout43(width, height, planets) {
	const cx = width / 2;
	const cy = height / 2;
	const R = Math.max(0, Math.min(width, height) / 2 - 1);
	const br = Math.max(8.5, R * 0.05);
	const ring = R * 0.7;
	const sep = ring > 0 ? Math.min(360 / Math.max(1, planets.length), (2 * br + 1.5) / ring / RAD) : 0;
	const lons = spread43(
		planets.map((p) => p.lon),
		sep
	);
	const tracks = planets.map((_, i) => R * (0.235 + 0.041 * i));
	return {
		cx,
		cy,
		R,
		br,
		tracks,
		badges: lons.map((lon) => ({ lon, ...point43(cx, cy, ring, lon) })),
		tips: planets.map((p, i) => point43(cx, cy, tracks[i], p.lon))
	};
}

/** Phases of a sun, pinion and internal ring train on a fixed carrier, with teeth meeting gaps. */
export function train43(ns, np, nr, count, sun) {
	const pinions = Array.from({ length: count }, (_, j) => {
		const phi = (j * TAU) / count;
		return { phi, rot: phi + Math.PI - (Math.PI - (phi - sun) * ns) / np };
	});
	return { sun, pinions, ring: -(TAU - Math.PI * np + sun * ns) / nr };
}

export function clock43(canvas, { dark, planets, signs, asc, mc, turn = 0, selected = -1, hover = -1 }) {
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || w < 20 || h < 20) return () => -1;
	const dpr = Math.min(3, globalThis.devicePixelRatio || 1);
	const bw = Math.round(w * dpr);
	const bh = Math.round(h * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
	ctx.clearRect(0, 0, w, h);

	const geo = layout43(w, h, planets);
	const { cx, cy, R, br, tracks, badges, tips } = geo;
	const at = (r, lon) => point43(cx, cy, r, lon);
	const C = dark
		? {
				plate: ['#182744', '#0b1428'],
				well: '#081021',
				metal: ['#927140', '#55452f', '#292c38'],
				edge: '#c9a45c',
				gold: '#e5c47c',
				ink: '#f7ead0',
				veil: 'rgba(7,14,30,.40)',
				badge: '#0c1730',
				line: 'rgba(229,196,124,.34)',
				zodiac: ['#15233f', '#1b2b4a'],
				glow: 0.9
			}
		: {
				plate: ['#fffaf0', '#ead9b8'],
				well: '#f7eedb',
				metal: ['#f0ddb2', '#ceaa6d', '#a98250'],
				edge: '#80592a',
				gold: '#8c602b',
				ink: '#352413',
				veil: 'rgba(255,249,235,.46)',
				badge: '#fffaf0',
				line: 'rgba(112,76,34,.36)',
				zodiac: ['#f5e8cd', '#ecdab7'],
				glow: 0.4
			};
	const hair = Math.max(0.6, R * 0.0024);

	const linear = (x, y, r, stops) => {
		const g = ctx.createLinearGradient(x - r * 0.7, y - r, x + r * 0.7, y + r);
		stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
		return g;
	};
	const circle = (x, y, r, fill, stroke, lw = hair) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		if (fill) {
			ctx.fillStyle = fill;
			ctx.fill();
		}
		if (stroke) {
			ctx.strokeStyle = stroke;
			ctx.lineWidth = lw;
			ctx.stroke();
		}
	};
	const line = (points, color, lw = hair) => {
		ctx.beginPath();
		points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
		ctx.strokeStyle = color;
		ctx.lineWidth = lw;
		ctx.stroke();
	};
	const text = (value, x, y, size, color, font = SERIF, weight = 600) => {
		ctx.font = `${weight} ${size}px ${font}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = color;
		ctx.fillText(value, x, y);
	};
	// Adds a toothed outline. A tip smaller than the root makes an internal gear.
	const teeth = (x, y, root, tip, n, rot) => {
		const step = TAU / n;
		for (let k = 0; k < n; k++) {
			const a = rot + k * step;
			[
				[root, -0.3],
				[tip, -0.16],
				[tip, 0.16],
				[root, 0.3]
			].forEach(([r, t], i) => {
				const px = x + r * Math.cos(a + t * step);
				const py = y + r * Math.sin(a + t * step);
				if (k || i) ctx.lineTo(px, py);
				else ctx.moveTo(px, py);
			});
		}
		ctx.closePath();
	};
	const hole = (x, y, r) => {
		ctx.moveTo(x + r, y);
		ctx.arc(x, y, r, 0, TAU);
		ctx.closePath();
	};
	const windows = (x, y, inner, outer, n, rot) => {
		for (let k = 0; k < n; k++) {
			const a = rot + (k * TAU) / n;
			const b = a + (TAU / n) * 0.8;
			ctx.moveTo(x + outer * Math.cos(a), y + outer * Math.sin(a));
			ctx.arc(x, y, outer, a, b);
			ctx.arc(x, y, inner, b, a, true);
			ctx.closePath();
		}
	};
	const metal = (x, y, r) => {
		ctx.fillStyle = linear(x, y, r, C.metal);
		ctx.fill('evenodd');
		ctx.strokeStyle = C.edge;
		ctx.lineWidth = hair;
		ctx.stroke();
	};

	// Bezel gear and dial plate.
	ctx.lineJoin = 'round';
	ctx.beginPath();
	teeth(cx, cy, R * 0.962, R * 0.992, R > 200 ? 180 : 120, -turn * RAD * 0.25);
	hole(cx, cy, R * 0.93);
	metal(cx, cy, R);
	circle(cx, cy, R * 0.945, linear(cx, cy, R, C.plate), C.gold, hair * 1.6);

	// Zodiac ring: whole names when all twelve fit, otherwise three letters.
	for (let i = 0; i < 12; i++) {
		ctx.beginPath();
		ctx.arc(cx, cy, R * 0.935, angle43(i * 30), angle43(i * 30 + 30), true);
		ctx.arc(cx, cy, R * 0.825, angle43(i * 30 + 30), angle43(i * 30), false);
		ctx.closePath();
		ctx.fillStyle = C.zodiac[i % 2];
		ctx.fill();
		line([at(R * 0.825, i * 30), at(R * 0.935, i * 30)], C.gold, hair * 1.3);
	}
	const signSize = Math.max(9, R * 0.04);
	const spacing = signSize * 0.1;
	ctx.font = `600 ${signSize}px ${SERIF}`;
	const span = (s) => [...s].reduce((sum, ch) => sum + ctx.measureText(ch).width + spacing, -spacing);
	const names = signs.map((s) => s.toUpperCase());
	const roomy = names.every((s) => span(s) < R * 0.88 * (TAU / 12) * 0.86);
	names.forEach((name, i) => {
		const label = roomy ? name : name.slice(0, 3);
		const mid = angle43(i * 30 + 15);
		const dir = Math.sin(mid) > 0 ? -1 : 1; // Keep the lower half upright.
		ctx.font = `600 ${signSize}px ${SERIF}`;
		let offset = -span(label) / 2;
		for (const ch of label) {
			const cw = ctx.measureText(ch).width;
			const a = mid + (dir * (offset + cw / 2)) / (R * 0.88);
			ctx.save();
			ctx.translate(cx + R * 0.88 * Math.cos(a), cy + R * 0.88 * Math.sin(a));
			ctx.rotate(a + (dir * Math.PI) / 2);
			text(ch, 0, 0, signSize, C.ink);
			ctx.restore();
			offset += cw + spacing;
		}
	});
	for (let d = 0; d < 360; d += R < 190 ? 5 : 1) {
		const len = d % 10 === 0 ? 0.034 : d % 5 === 0 ? 0.024 : 0.013;
		line([at(R * 0.822, d), at(R * (0.822 - len), d)], d % 10 ? C.line : C.gold);
	}
	circle(cx, cy, R * 0.825, null, C.gold, hair * 1.4);
	circle(cx, cy, R * 0.782, C.well, C.gold);

	// Two connected gear trains: the main wheel is also the inner train's ring.
	const fine = R >= 210 ? 1 : 0.5;
	const [ns, np, nr] = [120, 24, 168].map((n) => n * fine);
	const [is, ip, ir] = [48, 18, 84].map((n) => n * fine);
	const mod = (R * 1.28) / nr;
	const outer = train43(ns, np, nr, 6, turn * RAD);
	const inner = train43(is, ip, ir, 3, ((train43(is, ip, ir, 3, 0).ring - outer.sun) * ir) / is);
	const pitch = (n) => (n * mod) / 2;
	const add = mod * 0.9;
	const ded = mod * 1.1;
	const pinion = (r, n, { phi, rot }) => {
		const x = cx + r * Math.cos(phi);
		const y = cy + r * Math.sin(phi);
		const p = pitch(n);
		ctx.beginPath();
		teeth(x, y, p - ded, p + add, n, rot);
		windows(x, y, p * 0.36, p * 0.68, 4, rot);
		metal(x, y, p);
		circle(x, y, p * 0.2, dark ? '#a33c50' : '#b3475a', C.gold); // Ruby bearing.
		circle(x - p * 0.06, y - p * 0.06, p * 0.05, '#ffe9e4');
	};
	ctx.beginPath();
	hole(cx, cy, R * 0.664);
	teeth(cx, cy, pitch(nr) + ded, pitch(nr) - add, nr, outer.ring);
	metal(cx, cy, R * 0.66);
	ctx.beginPath();
	teeth(cx, cy, pitch(ns) - ded, pitch(ns) + add, ns, outer.sun);
	teeth(cx, cy, pitch(ir) + ded, pitch(ir) - add, ir, inner.ring);
	windows(cx, cy, R * 0.36, R * 0.423, 8, outer.sun);
	metal(cx, cy, R * 0.46);
	ctx.beginPath();
	teeth(cx, cy, pitch(is) - ded, pitch(is) + add, is, inner.sun);
	windows(cx, cy, R * 0.095, R * 0.15, 5, inner.sun);
	metal(cx, cy, R * 0.18);
	outer.pinions.forEach((p) => pinion(pitch(ns + np), np, p));
	inner.pinions.forEach((p) => pinion(pitch(is + ip), ip, p));
	circle(cx, cy, R * 0.664, C.veil, C.gold);

	// Coloured tracks. The brighter trail follows the direction and pace of motion.
	const focus = planets[hover] ? hover : planets[selected] ? selected : -1;
	const strength = (i) => (focus < 0 || focus === i || selected === i ? 1 : 0.5);
	planets.forEach((p, i) => {
		ctx.save();
		ctx.globalAlpha = 0.48 * strength(i);
		circle(cx, cy, tracks[i], null, p.color, Math.max(0.8, R * 0.0032));
		ctx.globalAlpha = 0.95 * strength(i);
		ctx.shadowColor = p.color;
		ctx.shadowBlur = R * 0.018 * dpr * C.glow;
		const back = p.speed < 0;
		const trail = Math.min(38, 7 + Math.abs(p.speed || 0) * 2.3) * (back ? -1 : 1);
		ctx.beginPath();
		ctx.arc(cx, cy, tracks[i], angle43(p.lon - trail), angle43(p.lon), !back);
		ctx.strokeStyle = p.color;
		ctx.lineWidth = Math.max(1.4, R * 0.0075);
		ctx.lineCap = 'round';
		ctx.stroke();
		ctx.restore();
	});

	// AC and MC sit on the rim; faint opposite marks complete each axis.
	const pr = Math.max(8, R * 0.034);
	[
		['AC', asc],
		['MC', mc]
	].forEach(([label, lon]) => {
		if (!Number.isFinite(lon)) return;
		line([at(R * 0.782, lon + 180), at(R * 0.935, lon + 180)], C.line, hair * 2);
		line([at(R * 0.8, lon), at(R - pr, lon)], C.gold, Math.max(1.4, R * 0.006));
		const wide = (R * 0.012) / (R * 0.81) / RAD;
		const points = [at(R * 0.768, lon), at(R * 0.812, lon - wide), at(R * 0.812, lon + wide)];
		ctx.beginPath();
		points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
		ctx.closePath();
		ctx.fillStyle = C.gold;
		ctx.fill();
		const p = at(R - pr, lon);
		circle(p.x, p.y, pr, C.badge, C.gold, hair * 1.8);
		text(label, p.x, p.y + pr * 0.05, Math.max(8, pr * 0.88), C.ink, SERIF, 700);
	});

	// Hands stop on their own tracks; leaders join the exact point to the badge.
	const drawOrder = planets.map((_, i) => i).sort((a, b) => (a === focus) - (b === focus) || b - a);
	drawOrder.forEach((i) => {
		const p = planets[i];
		const tip = tips[i];
		const a = angle43(p.lon);
		const half = Math.max(1, R * (i === focus ? 0.0075 : 0.005));
		ctx.save();
		ctx.globalAlpha = strength(i);
		line([tip, at(R * 0.652, p.lon), badges[i]], p.color, Math.max(0.8, R * 0.003));
		line([at(R * 0.782, p.lon), at(R * 0.816, p.lon)], p.color, Math.max(1.8, R * 0.008));
		ctx.beginPath();
		ctx.moveTo(cx - Math.sin(a) * half, cy + Math.cos(a) * half);
		ctx.lineTo(tip.x, tip.y);
		ctx.lineTo(cx + Math.sin(a) * half, cy - Math.cos(a) * half);
		ctx.closePath();
		ctx.fillStyle = p.color;
		ctx.fill();
		ctx.strokeStyle = dark ? 'rgba(4,9,20,.65)' : 'rgba(54,34,14,.5)';
		ctx.lineWidth = hair * 0.7;
		ctx.stroke();
		ctx.shadowColor = p.color;
		ctx.shadowBlur = R * 0.035 * dpr * C.glow;
		circle(tip.x, tip.y, Math.max(2.3, R * 0.0125), p.color);
		ctx.shadowBlur = 0;
		circle(tip.x, tip.y, Math.max(0.9, R * 0.005), '#fffdf4');
		ctx.restore();
	});

	// Gold spindle with a screw slot that shows the crank movement.
	circle(cx, cy, R * 0.073, linear(cx, cy, R * 0.073, ['#fff0bd', '#c7943f', '#694419']), C.edge, hair * 1.5);
	circle(cx, cy, R * 0.05, linear(cx, cy, R * 0.05, ['#9d6d2a', '#e7bd69', '#fff0bd']), '#79511f');
	const slot = { x: Math.cos(turn * RAD) * R * 0.033, y: Math.sin(turn * RAD) * R * 0.033 };
	line(
		[
			{ x: cx - slot.x, y: cy - slot.y },
			{ x: cx + slot.x, y: cy + slot.y }
		],
		'#593812',
		Math.max(1.5, R * 0.009)
	);

	drawOrder.forEach((i) => {
		const p = planets[i];
		const { x, y } = badges[i];
		const active = i === hover || i === selected;
		const r = br * (active ? 1.1 : 1);
		ctx.save();
		ctx.globalAlpha = active || focus < 0 ? 1 : 0.82;
		ctx.shadowColor = p.color;
		ctx.shadowBlur = r * (active ? 1.5 : 0.65) * dpr * C.glow;
		circle(x, y, r, C.badge);
		ctx.shadowBlur = 0;
		if (p.speed < 0) ctx.setLineDash([r * 0.38, r * 0.2]); // Broken rim: retrograde.
		circle(x, y, r - 0.8, null, p.color, active ? 2.4 : 1.5);
		ctx.setLineDash([]);
		if (i === selected) circle(x, y, r + 1.5, null, C.gold, 1.2);
		// The text variation selector prevents emoji versions of Venus and Mars.
		text(p.glyph.replace(/\uFE0F|\uFE0E/g, '') + '\uFE0E', x, y + r * 0.05, r * 1.4, C.ink, SYMBOL, 500);
		ctx.restore();
	});

	// A small caption opposite the active hand, where there is room for it.
	if (focus >= 0 && R >= 150) {
		const p = planets[focus];
		const lon = norm(p.lon);
		const size = Math.max(11, R * 0.036);
		const label = `${p.name}  ${Math.floor(lon % 30)}° ${signs[Math.floor(lon / 30)]}`;
		ctx.font = `600 ${size}px ${SERIF}`;
		const ph = size * 1.8;
		const half = ctx.measureText(label).width / 2 + size * 0.2;
		const y = cy + R * 0.15 * (tips[focus].y > cy ? -1 : 1);
		ctx.beginPath();
		ctx.arc(cx - half, y, ph / 2, Math.PI / 2, Math.PI * 1.5);
		ctx.arc(cx + half, y, ph / 2, -Math.PI / 2, Math.PI / 2);
		ctx.closePath();
		ctx.fillStyle = C.badge;
		ctx.fill();
		ctx.strokeStyle = p.color;
		ctx.lineWidth = hair * 1.6;
		ctx.stroke();
		text(label, cx, y, size, C.ink);
	}

	const nearest = (points, x, y, limit) => {
		let best = -1;
		let distance = limit;
		points.forEach((p, i) => {
			const d = Math.hypot(p.x - x, p.y - y);
			if (d <= distance) [best, distance] = [i, d];
		});
		return best;
	};
	return (x, y) => {
		const badge = nearest(badges, x, y, br);
		if (badge >= 0) return badge;
		const tip = nearest(tips, x, y, 7);
		return tip >= 0 ? tip : nearest(badges, x, y, Math.max(18, br + 4));
	};
}
