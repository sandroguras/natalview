// risingDial32.mjs
const RAD = Math.PI / 180;
export const DIAL = Object.freeze({
	inner: 0.56,
	outer: 1,
	glyph: 1.14,
	ring: 1.26,
	height: 0.62,
	lift: 0.05,
	gap: 0.6
});
const DARK = {
	deep: [16, 34, 86],
	bright: [86, 144, 244],
	top: [38, 72, 150],
	gold: [242, 202, 116],
	line: [152, 180, 236],
	ring: [92, 146, 250],
	floor: [12, 22, 52],
	ink: '#f6edd6',
	halo: 'rgba(7,13,32,.85)'
};
const LIGHT = {
	deep: [66, 94, 164],
	bright: [152, 180, 234],
	top: [204, 216, 242],
	gold: [156, 104, 38],
	line: [122, 98, 62],
	ring: [178, 130, 64],
	floor: [246, 238, 220],
	ink: '#2b2315',
	halo: 'rgba(255,251,240,.9)'
};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mod = (v, n) => ((v % n) + n) % n;
const rgba = (c, a) => `rgba(${c.map(Math.round).join(',')},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function formatDuration(minutes) {
	const total = Math.max(0, Math.round(Number(minutes) || 0));
	return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Orthographic camera. Angles run counter-clockwise from the right; z rises from the base. */
export function createProjection(width, height, tilt) {
	const t = clamp(Number.isFinite(tilt) ? tilt : 45, 15, 80) * RAD;
	const s = Math.sin(t),
		c = Math.cos(t);
	const margin = Math.max(4, Math.min(width, height) * 0.015);
	const rise = (DIAL.height + DIAL.lift) * c;
	const tall = 2 * (DIAL.glyph * s + 0.2) + rise;
	const R = Math.max(1, Math.min((width - 2 * margin) / (2 * (DIAL.glyph + 0.2)), (height - 2 * margin) / tall));
	const cx = width / 2,
		cy = height / 2 + (rise * R) / 2;
	return {
		R,
		cx,
		cy,
		s,
		c,
		project: (r, deg, z = 0) => [cx + R * r * Math.cos(deg * RAD), cy - R * (r * Math.sin(deg * RAD) * s + z * c)],
		ground(x, y) {
			const u = (x - cx) / R,
				v = (cy - y) / (R * s);
			return { r: Math.hypot(u, v), deg: mod(Math.atan2(v, u) / RAD, 360) };
		}
	};
}

export function pointInPolygon(x, y, points) {
	let inside = false;
	for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
		const [ax, ay] = points[i],
			[bx, by] = points[j];
		if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
	}
	return inside;
}

/** The part of a wedge in the front (side -1) or rear (side 1) half of the dial. */
function visibleSpan(a, b, side) {
	const cut = Math.ceil(a / 180) * 180;
	const spans =
		cut > a && cut < b
			? [
					[a, cut],
					[cut, b]
				]
			: [[a, b]];
	return spans.find(([p, q]) => side * Math.sin(((p + q) / 2) * RAD) > 1e-9);
}

export function buildDial(width, height, rows, { roll = 0, tilt = 45 } = {}) {
	const view = createProjection(width, height, tilt),
		{ project, R } = view;
	const minutes = rows.map((row) => (Number.isFinite(row.minutes) ? Math.max(0, row.minutes) : 0));
	const max = Math.max(1, ...minutes),
		start = 180 + (Number.isFinite(roll) ? roll : 0);
	const arc = (r, a, b, z) => {
		const n = Math.max(1, Math.ceil((b - a) / 3));
		return Array.from({ length: n + 1 }, (_, i) => project(r, a + ((b - a) * i) / n, z));
	};
	const bars = rows.map((row, index) => {
		const a = start + index * 30 + DIAL.gap,
			b = start + (index + 1) * 30 - DIAL.gap;
		const mid = (a + b) / 2,
			h = (minutes[index] / max) * DIAL.height,
			faces = [];
		const wall = (kind, normal, edge) =>
			faces.push({
				kind,
				edge,
				points: [...edge(0), ...edge(h).reverse()],
				light: 0.5 + 0.5 * Math.cos((normal - 215) * RAD)
			});
		const radial = (deg) => (z) => [project(DIAL.inner, deg, z), project(DIAL.outer, deg, z)];
		if (h > 0) {
			// This order is back to front within one prism; faces turned from the camera are omitted.
			const rear = visibleSpan(a, b, 1),
				front = visibleSpan(a, b, -1);
			if (rear) wall('inner', (rear[0] + rear[1]) / 2 + 180, (z) => arc(DIAL.inner, ...rear, z));
			if (Math.cos(a * RAD) > 0) wall('start', a - 90, radial(a));
			if (Math.cos(b * RAD) < 0) wall('end', b + 90, radial(b));
			if (front) wall('outer', (front[0] + front[1]) / 2, (z) => arc(DIAL.outer, ...front, z));
		}
		const top = [...arc(DIAL.outer, a, b, h), ...arc(DIAL.inner, a, b, h).reverse()];
		// Rear glyphs rise with their own bar so that it cannot cover them.
		const k = clamp((Math.sin(mid * RAD) - 0.05) / 0.55, 0, 1),
			lift = k * k * (3 - 2 * k) * (h + DIAL.lift);
		return {
			index,
			row,
			mid,
			height: h,
			faces,
			top,
			minutes: minutes[index],
			center: project((DIAL.inner + DIAL.outer) / 2, mid, h),
			glyph: project(DIAL.glyph, mid, lift),
			foot: project(DIAL.glyph, mid)
		};
	});
	// Radial planes separate the wedges, so sorting by mid-angle gives an exact painter's order.
	const order = [...bars].sort((p, q) => Math.sin(q.mid * RAD) - Math.sin(p.mid * RAD));
	return {
		...view,
		bars,
		order,
		start,
		max,
		arc,
		glyphRadius: Math.max(11, R * 0.1),
		pointerSize: Math.max(6, R * 0.07)
	};
}

export function hitDial(scene, x, y) {
	const label = scene.bars.find((bar) => Math.hypot(x - bar.glyph[0], y - bar.glyph[1]) <= scene.glyphRadius);
	if (label) return label.index;
	for (let i = scene.order.length - 1; i >= 0; i--) {
		const bar = scene.order[i];
		if (pointInPolygon(x, y, bar.top) || bar.faces.some((face) => pointInPolygon(x, y, face.points)))
			return bar.index;
	}
	const { r, deg } = scene.ground(x, y);
	if (!(r >= DIAL.inner && r <= DIAL.ring)) return -1;
	const index = Math.floor(mod(deg - scene.start, 360) / 30) % 12;
	return index < scene.bars.length ? index : -1;
}

export function risingDial32(
	canvas,
	rows,
	{ roll = 0, tilt = 45, dark = true, active = -1, selected = -1, hover = -1 } = {}
) {
	const width = canvas.clientWidth,
		height = canvas.clientHeight;
	if (!width || !height) return () => -1;
	const scene = buildDial(width, height, rows, { roll, tilt }),
		{ R, cx, cy, s, project, arc } = scene;
	const hit = (x, y) => hitDial(scene, x, y);
	const dpr = clamp(globalThis.devicePixelRatio || 1, 1, 3);
	const bw = Math.round(width * dpr),
		bh = Math.round(height * dpr);
	if (canvas.width !== bw) canvas.width = bw;
	if (canvas.height !== bh) canvas.height = bh;
	const ctx = canvas.getContext('2d');
	if (!ctx) return hit;
	const C = dark ? DARK : LIGHT,
		fine = Math.max(0.6, R / 320);
	const trace = (points, close = true) => {
		ctx.beginPath();
		points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
		if (close) ctx.closePath();
	};
	const stroke = (color, line, glow = 0) => {
		ctx.save();
		if (glow) Object.assign(ctx, { shadowColor: color, shadowBlur: glow * dpr });
		Object.assign(ctx, { strokeStyle: color, lineWidth: line });
		ctx.stroke();
		ctx.restore();
	};
	const ellipse = (r, z = 0) => {
		const [x, y] = project(0, 0, z);
		ctx.beginPath();
		ctx.ellipse(x, y, R * r, R * r * s, 0, 0, Math.PI * 2);
	};
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, width, height);
	Object.assign(ctx, { lineJoin: 'round', lineCap: 'round', textAlign: 'center', textBaseline: 'middle' });

	// Base: a soft floor, luminous rims and sign divisions.
	const floor = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * DIAL.ring);
	floor.addColorStop(0, rgba(C.floor, 0));
	floor.addColorStop(0.6, rgba(C.floor, 0.75));
	floor.addColorStop(1, rgba(mix(C.floor, C.ring, 0.22), 0.9));
	ellipse(DIAL.ring);
	ctx.fillStyle = floor;
	ctx.fill();
	for (const r of [DIAL.inner - 0.03, DIAL.outer + 0.02, DIAL.ring]) {
		ellipse(r);
		stroke(rgba(C.ring, r === DIAL.ring ? 0.95 : 0.6), fine * (r === DIAL.ring ? 2 : 1.2), R * 0.07);
	}
	rows.forEach((_, i) => {
		trace([project(DIAL.outer + 0.02, scene.start + i * 30), project(DIAL.ring, scene.start + i * 30)], false);
		stroke(rgba(C.line, 0.45), fine);
	});
	// Coaxial hour rings sit at true histogram heights and continue as contours on the walls.
	const step = scene.max > 480 ? 120 : 60,
		levels = [];
	for (let m = step; m <= scene.max; m += step) levels.push((m / scene.max) * DIAL.height);
	for (const z of levels) {
		ellipse(DIAL.outer, z);
		stroke(rgba(C.line, 0.24), fine * 0.8);
	}
	for (const bar of scene.bars) {
		trace([bar.foot, bar.glyph], false);
		stroke(rgba(C.line, 0.35), fine);
	}

	const durationSize = clamp(R * 0.095, 10, 24);
	for (const bar of scene.order) {
		const chosen = bar.index === selected,
			hot = bar.index === hover;
		for (const face of bar.faces) {
			const ys = face.points.map((p) => p[1]),
				tone = mix(C.deep, C.bright, clamp(face.light * 0.7 + (hot ? 0.25 : 0), 0, 1));
			const paint = ctx.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
			paint.addColorStop(0, rgba(mix(tone, C.bright, 0.3), 0.88));
			paint.addColorStop(1, rgba(tone, 0.6));
			trace(face.points);
			ctx.fillStyle = paint;
			ctx.fill();
			stroke(rgba(chosen ? C.gold : C.bright, chosen ? 0.9 : 0.4), fine * (chosen ? 1.5 : 0.8));
			for (const z of levels.filter((level) => level < bar.height - 1e-6)) {
				trace(face.edge(z), false);
				stroke(rgba(dark ? C.line : [255, 250, 238], 0.35), fine * 0.8);
			}
		}
		trace(bar.top);
		ctx.fillStyle = rgba(chosen ? mix(C.top, C.gold, 0.18) : hot ? mix(C.top, C.bright, 0.25) : C.top, 0.94);
		ctx.fill();
		stroke(
			rgba(chosen || hot ? C.gold : C.bright, chosen ? 1 : 0.75),
			fine * (chosen ? 2.6 : 1.2),
			chosen ? R * 0.1 : 0
		);
		if (chosen) stroke(rgba(mix(C.gold, [255, 255, 255], 0.35), 1), fine);
		const text = formatDuration(bar.minutes),
			[x, y] = bar.center;
		ctx.font = `600 ${durationSize}px system-ui, sans-serif`;
		const hw = ctx.measureText(text).width / 2 + 2,
			hh = durationSize * 0.42;
		const fits = [
			[-hw, -hh],
			[hw, -hh],
			[hw, hh],
			[-hw, hh]
		].every(([dx, dy]) => pointInPolygon(x + dx, y + dy, bar.top));
		if (fits) {
			ctx.fillStyle = C.ink;
			ctx.fillText(text, x, y);
		}
	}

	// Labels come last so that they stay legible at low elevations.
	ctx.font = `${Math.max(14, R * 0.145)}px "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", serif`;
	for (const {
		index,
		row,
		glyph: [x, y],
		mid
	} of scene.bars) {
		const text = `${String(row.glyph).replace(/[\uFE0E\uFE0F]/g, '')}\uFE0E`;
		Object.assign(ctx, { strokeStyle: C.halo, lineWidth: Math.max(3, R * 0.025) });
		ctx.strokeText(text, x, y);
		ctx.fillStyle = [active, selected, hover].includes(index) ? rgba(C.gold, 1) : C.ink;
		ctx.fillText(text, x, y);
		if (index !== active) continue;
		trace(arc(DIAL.ring, mid - 14, mid + 14, 0), false);
		stroke(rgba(C.gold, 1), fine * 3, R * 0.06);
		const dx = Math.cos(mid * RAD),
			dy = -Math.sin(mid * RAD) * s,
			n = Math.hypot(dx, dy),
			ux = dx / n,
			uy = dy / n;
		const near = scene.glyphRadius,
			far = near + scene.pointerSize,
			half = scene.pointerSize * 0.65;
		trace([
			[x + ux * near, y + uy * near],
			[x + ux * far - uy * half, y + uy * far + ux * half],
			[x + ux * far + uy * half, y + uy * far - ux * half]
		]);
		ctx.fillStyle = rgba(C.gold, 1);
		ctx.fill();
		stroke(C.halo, fine);
	}
	return hit;
}
