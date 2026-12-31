// bridge46.mjs: two birthplaces and the great circle between them, on an orthographic Canvas2D globe.
// Drag convention: increasing roll turns the globe to the right, increasing tilt turns it downwards.
// At roll 0 and tilt 45 the route midpoint faces the viewer with north up.
const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const HIT_RADIUS = 22;
const MISS = () => -1;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const blend = (a, s, b, t) => [a[0] * s + b[0] * t, a[1] * s + b[1] * t, a[2] * s + b[2] * t];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const size = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => blend(a, 1 / size(a), a, 0);
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const finite = (n, fallback) => (Number.isFinite(n) ? n : fallback);

function vector(lat, lng) {
	const c = Math.cos(lat * RAD);
	return [c * Math.cos(lng * RAD), c * Math.sin(lng * RAD), Math.sin(lat * RAD)];
}

const THEMES = {
	dark: {
		sphere: ['#28518f', '#122b5c', '#060f2a'],
		air: '92,157,255',
		airAlpha: 0.32,
		grid: 'rgba(232,193,112,.17)',
		equator: 'rgba(240,204,128,.46)',
		coastGlow: 'rgba(96,190,255,.2)',
		coast: 'rgba(170,222,255,.88)',
		rim: 'rgba(158,202,255,.75)',
		tick: 'rgba(232,193,112,.5)',
		track: 'rgba(255,240,208,.42)',
		rose: [255, 112, 158],
		cyan: [78, 226, 246],
		point: '#ffffff',
		accent: '#ffe0a0',
		ink: '#08142f'
	},
	light: {
		sphere: ['#fffdf7', '#f3e8d3', '#d9c29c'],
		air: '160,112,54',
		airAlpha: 0.2,
		grid: 'rgba(137,91,39,.2)',
		equator: 'rgba(137,91,39,.52)',
		coastGlow: 'rgba(160,104,42,.15)',
		coast: 'rgba(112,70,26,.88)',
		rim: 'rgba(126,82,34,.75)',
		tick: 'rgba(126,82,34,.55)',
		track: 'rgba(88,56,24,.48)',
		rose: [194, 38, 92],
		cyan: [0, 122, 146],
		point: '#fffdf8',
		accent: '#74451a',
		ink: '#ffffff'
	}
};

const GRID = [];
for (let lng = 0; lng < 360; lng += 15) {
	const end = lng % 90 === 0 ? 90 : 75;
	const line = [];
	for (let lat = -end; lat <= end; lat += 5) line.push(vector(lat, lng));
	GRID.push(line);
}
for (let lat = -75; lat <= 75; lat += 15) if (lat !== 0) GRID.push(parallel(lat));
const EQUATOR = [parallel(0)];

function parallel(lat) {
	return Array.from({ length: 91 }, (_, i) => vector(lat, i * 4));
}

// Coastline vectors are cached by array identity, so pass the same land array on every frame.
const coastCache = new WeakMap();
function coastlines(land) {
	if (!Array.isArray(land)) return [];
	const cached = coastCache.get(land);
	if (cached) return cached;
	const lines = [];
	for (const source of land) {
		let line = [];
		let previous = null;
		for (const point of source) {
			// Map polygons are often closed along the date line or a pole. Those edges are not coast.
			const seam =
				previous &&
				((Math.abs(previous[0]) > 179.99 && Math.abs(point[0]) > 179.99) ||
					(Math.abs(previous[1]) > 89.9 && Math.abs(point[1]) > 89.9));
			if (seam) {
				if (line.length > 1) lines.push(line);
				line = [];
			}
			line.push(vector(point[1], point[0]));
			previous = point;
		}
		if (line.length > 1) lines.push(line);
	}
	coastCache.set(land, lines);
	return lines;
}

// Pure view geometry, shared by the renderer, hit testing and tests.
export function geometry46(width, height, { route, roll = 0, tilt = 45 }) {
	const surface = route.map((point) => vector(point.lat, point.lng));
	const start = surface[0];
	const end = surface[surface.length - 1];
	const middle = surface[surface.length >> 1];
	let up = blend([0, 0, 1], 1, middle, -middle[2]);
	if (size(up) < 1e-4) up = blend([1, 0, 0], 1, middle, -middle[0]);
	up = unit(up);
	const east = cross(up, middle);

	const spin = finite(roll, 0) * RAD;
	const pitch = (clamp(finite(tilt, 45), 15, 80) - 45) * RAD;
	const facing = blend(middle, Math.cos(spin), east, -Math.sin(spin));
	const right = blend(east, Math.cos(spin), middle, Math.sin(spin));
	const front = blend(facing, Math.cos(pitch), up, Math.sin(pitch));
	const top = blend(up, Math.cos(pitch), facing, -Math.sin(pitch));
	const cx = width / 2;
	const cy = height / 2;
	const radius = Math.min(width, height) * 0.39;

	const project = (v) => {
		const x = dot(v, right);
		const y = dot(v, top);
		const z = dot(v, front);
		return { x: cx + x * radius, y: cy - y * radius, z, visible: z >= -1e-3 || x * x + y * y > 1.000001 };
	};

	// Seen from directly above, a purely radial arc looks flat. Leaning it to one side keeps its height readable.
	const chord = blend(end, 1, start, -1);
	const along = blend(chord, 1, middle, -dot(chord, middle));
	let side = size(along) > 1e-7 ? unit(cross(middle, along)) : [0, 0, 0];
	if (dot(side, up) < 0) side = blend(side, -1, side, 0);
	const separation = Math.atan2(size(cross(start, end)), dot(start, end));
	const rise = 0.23 * Math.min(1, Math.sqrt(separation / 1.4));
	const raised = surface.map((v, i) => {
		const h = rise * Math.sin((Math.PI * i) / Math.max(1, surface.length - 1));
		return blend(v, 1 + h, side, h * 1.05);
	});
	const ground = surface.map(project);
	const arc = raised.map(project);

	const first = ground[0];
	const last = ground[ground.length - 1];
	const gap = Math.hypot(last.x - first.x, last.y - first.y);
	const dx = gap < 1 ? 1 : (last.x - first.x) / gap;
	const dy = gap < 1 ? 0 : (last.y - first.y) / gap;
	const anchors = [first, last].map((point, i) => {
		const direction = i ? 1 : -1;
		return {
			...point,
			index: i ? route.length - 1 : 0,
			badge: {
				x: clamp(point.x + dx * 21 * direction, 13, width - 13),
				y: clamp(point.y + dy * 21 * direction, 13, height - 13)
			}
		};
	});
	return { cx, cy, radius, project, raised, ground, arc, anchors };
}

// Strokes surface lines, ending each one exactly on the limb when it passes behind the globe.
function traceSurface(ctx, lines, { project, cx, cy, radius }) {
	ctx.beginPath();
	for (const line of lines) {
		let previous = null;
		for (const v of line) {
			const point = project(v);
			const shown = point.z >= 0;
			if (!previous) {
				if (shown) ctx.moveTo(point.x, point.y);
			} else if (shown && previous.z >= 0) {
				ctx.lineTo(point.x, point.y);
			} else if (shown || previous.z >= 0) {
				const k = previous.z / (previous.z - point.z);
				const x = previous.x + (point.x - previous.x) * k - cx;
				const y = previous.y + (point.y - previous.y) * k - cy;
				const scale = radius / (Math.hypot(x, y) || radius);
				if (shown) {
					ctx.moveTo(cx + x * scale, cy + y * scale);
					ctx.lineTo(point.x, point.y);
				} else {
					ctx.lineTo(cx + x * scale, cy + y * scale);
				}
			}
			previous = point;
		}
	}
}

export function bridge46(
	canvas,
	{ dark = true, route = [], roll = 0, tilt = 45, land = [], selected = 50, hover = -1, labels = [] } = {}
) {
	const width = canvas.clientWidth;
	const height = canvas.clientHeight;
	const ctx = canvas.getContext('2d');
	if (!ctx || !(width > 0) || !(height > 0) || !route.length) return MISS;
	const dpr = clamp(finite(globalThis.devicePixelRatio, 1), 1, 3);
	const backingWidth = Math.round(width * dpr);
	const backingHeight = Math.round(height * dpr);
	if (canvas.width !== backingWidth) canvas.width = backingWidth;
	if (canvas.height !== backingHeight) canvas.height = backingHeight;

	const theme = dark ? THEMES.dark : THEMES.light;
	const geo = geometry46(width, height, { route, roll, tilt });
	const { cx, cy, radius, ground, arc, anchors } = geo;
	const last = route.length - 1;
	const chosen = clamp(Math.round(finite(selected, 50)), 0, last);
	const middle = route.length >> 1;
	const compact = Math.min(width, height) < 330;

	const stroke = (style, lineWidth) => {
		ctx.strokeStyle = style;
		ctx.lineWidth = lineWidth;
		ctx.stroke();
	};
	const disc = (x, y, r, style) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		ctx.fillStyle = style;
		ctx.fill();
	};
	const ring = (x, y, r, style, lineWidth) => {
		ctx.beginPath();
		ctx.arc(x, y, r, 0, TAU);
		stroke(style, lineWidth);
	};
	const tint = (t, alpha = 1) => {
		const c = theme.rose.map((channel, i) => Math.round(channel + (theme.cyan[i] - channel) * t));
		return `rgba(${c.join(',')},${alpha})`;
	};

	ctx.save();
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, width, height);
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';

	// Atmosphere, sphere and the engraved bezel.
	const air = ctx.createRadialGradient(cx, cy, radius * 0.96, cx, cy, radius * 1.24);
	air.addColorStop(0, `rgba(${theme.air},${theme.airAlpha})`);
	air.addColorStop(1, `rgba(${theme.air},0)`);
	disc(cx, cy, radius * 1.24, air);
	const sphere = ctx.createRadialGradient(cx - radius * 0.32, cy - radius * 0.38, radius * 0.05, cx, cy, radius);
	theme.sphere.forEach((color, i) => sphere.addColorStop([0, 0.52, 1][i], color));
	disc(cx, cy, radius, sphere);
	ctx.beginPath();
	for (let i = 0; i < 72; i++) {
		const angle = i * 5 * RAD + finite(roll, 0) * RAD;
		const outer = radius * (i % 6 ? 1.055 : 1.08);
		ctx.moveTo(cx + Math.cos(angle) * radius * 1.035, cy + Math.sin(angle) * radius * 1.035);
		ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
	}
	stroke(theme.tick, 0.8);

	// Surface lines. Two strokes make the coast glow without a costly canvas shadow.
	traceSurface(ctx, GRID, geo);
	stroke(theme.grid, 0.7);
	traceSurface(ctx, EQUATOR, geo);
	stroke(theme.equator, 0.9);
	traceSurface(ctx, coastlines(land), geo);
	stroke(theme.coastGlow, compact ? 3.5 : 5);
	stroke(theme.coast, compact ? 0.8 : 1.05);
	ring(cx, cy, radius, theme.rim, 1.1);

	// Dotted ground track and the lines that tie the raised arc to the surface.
	const drop = (index, style) => {
		if (!ground[index].visible || !arc[index].visible) return;
		ctx.beginPath();
		ctx.moveTo(ground[index].x, ground[index].y);
		ctx.lineTo(arc[index].x, arc[index].y);
		stroke(style, 1);
	};
	ctx.setLineDash([1, 4]);
	ctx.beginPath();
	ground.forEach((point, i) => {
		if (!point.visible) return;
		if (i && ground[i - 1].visible) ctx.lineTo(point.x, point.y);
		else ctx.moveTo(point.x, point.y);
	});
	stroke(theme.track, 1.4);
	drop(middle, theme.accent);
	if (chosen !== middle) drop(chosen, theme.track);
	ctx.setLineDash([]);

	// The luminous arc blends from the first birthplace's color into the second.
	for (const [lineWidth, alpha] of [
		[11, 0.1],
		[6, 0.2],
		[2.4, 1]
	]) {
		ctx.lineCap = alpha === 1 ? 'round' : 'butt';
		for (let i = 1; i <= last; i++) {
			if (!arc[i - 1].visible || !arc[i].visible) continue;
			ctx.beginPath();
			ctx.moveTo(arc[i - 1].x, arc[i - 1].y);
			ctx.lineTo(arc[i].x, arc[i].y);
			stroke(tint((i - 0.5) / last, alpha), lineWidth);
		}
	}
	ctx.lineCap = 'round';

	if (arc[middle].visible) {
		ctx.setLineDash([1, 3.4]);
		ring(arc[middle].x, arc[middle].y, 9.5, theme.accent, 1.7);
		ctx.setLineDash([]);
		disc(arc[middle].x, arc[middle].y, 2, theme.accent);
	}

	ctx.font = '700 12px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	anchors.forEach((anchor, i) => {
		if (!anchor.visible) return;
		disc(anchor.x, anchor.y, 11, tint(i, 0.2));
		// The second ring is wider, so both stay visible when the birthplaces coincide.
		ring(anchor.x, anchor.y, i ? 8 : 5.5, tint(i), 1.5);
		disc(anchor.x, anchor.y, 3.2, tint(i));
		disc(anchor.badge.x, anchor.badge.y, 10, tint(i));
		ctx.fillStyle = theme.ink;
		ctx.fillText(String(labels[i] ?? '').slice(0, 2), anchor.badge.x, anchor.badge.y + 0.5);
	});

	const hovered = Number.isInteger(hover) && hover >= 0 && hover <= last ? arc[hover] : null;
	if (hovered?.visible && hover !== chosen) {
		disc(hovered.x, hovered.y, 8, tint(hover / Math.max(1, last), 0.25));
		ring(hovered.x, hovered.y, 5, theme.accent, 1.5);
	}
	const point = arc[chosen];
	if (point.visible) {
		const t = chosen / Math.max(1, last);
		disc(point.x, point.y, 13, tint(t, 0.2));
		disc(point.x, point.y, 6, theme.point);
		ring(point.x, point.y, 6, tint(t), 2.2);
	}
	ctx.restore();

	return (x, y) => {
		if (!Number.isFinite(x) || !Number.isFinite(y)) return -1;
		let best = HIT_RADIUS;
		let found = -1;
		const consider = (target, index) => {
			const distance = Math.hypot(target.x - x, target.y - y);
			if (distance > HIT_RADIUS) return;
			// Coincident points resolve to the one nearest the selection, so a shared birthplace never jumps.
			const tied = Math.abs(distance - best) < 0.01;
			const closer = Math.abs(index - chosen) < Math.abs(found - chosen);
			if (found < 0 || (tied ? closer : distance < best)) {
				best = distance;
				found = index;
			}
		};
		arc.forEach((target, index) => target.visible && consider(target, index));
		anchors.forEach((anchor) => anchor.visible && consider(anchor.badge, anchor.index));
		return found;
	};
}
