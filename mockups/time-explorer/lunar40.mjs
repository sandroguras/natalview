const D = Math.PI / 180,
	AU = 149597870.7;
const wrap = (x) => ((x % 360) + 360) % 360;
const stages = [
	'New Moon',
	'Waxing crescent',
	'First quarter',
	'Waxing gibbous',
	'Full Moon',
	'Waning gibbous',
	'Last quarter',
	'Waning crescent'
];
export function lunar40(sw, t) {
	const [a, b, r] = sw.calc_ut(t, 1, 2),
		[s, u, d] = sw.calc_ut(t, 0, 2);
	const angle = wrap(a - s);
	const cosine = Math.cos((a - s) * D) * Math.cos(b * D) * Math.cos(u * D) + Math.sin(b * D) * Math.sin(u * D);
	const cosPhase = (r - d * cosine) / Math.sqrt(r * r + d * d - 2 * r * d * cosine);
	const [ra, dec] = sw.calc_ut(t, 1, 2050),
		[sun, lat] = sw.calc_ut(t, 0, 2050);
	const delta = (sun - ra) * D;
	const pa = Math.atan2(
		Math.cos(lat * D) * Math.sin(delta),
		Math.sin(lat * D) * Math.cos(dec * D) - Math.cos(lat * D) * Math.sin(dec * D) * Math.cos(delta)
	);
	return {
		angle,
		lit: (1 + cosPhase) / 2,
		lon: a,
		km: Math.round(r * AU),
		pa,
		stage: stages[Math.round(angle / 45) % 8]
	};
}
export function nearest40(sw, t, lo, hi) {
	const find = (jd, dir) => sw.lun_eclipse_when(jd, 2, 0, dir);
	const pair = [find(t - 1, 1), find(t - 1, 0), find(t + 1, 0)].filter(
		(e) => e && e.tret[0] >= lo && e.tret[0] <= hi
	);
	const event = pair.sort((a, b) => Math.abs(a.tret[0] - t) - Math.abs(b.tret[0] - t))[0];
	if (!event) return null;
	const mid = event.tret[0];
	const before = find(mid - 1, 1)?.tret[0],
		after = find(mid + 1, 0)?.tret[0];
	return { event, mid, before, after, from: (before + mid) / 2, to: (after + mid) / 2 };
}
// East/north offsets from the antisolar point in units of apparent lunar radius.
export function offset40(sw, t) {
	const [ra, dec, r] = sw.calc_ut(t, 1, 2050),
		[sun, lat] = sw.calc_ut(t, 0, 2050);
	const dx = (ra - sun - 180) * D,
		phi = dec * D,
		base = -lat * D;
	const scale = (r * AU) / 1737.4;
	return {
		x: Math.cos(phi) * Math.sin(dx) * scale,
		y: (Math.sin(phi) * Math.cos(base) - Math.cos(phi) * Math.sin(base) * Math.cos(dx)) * scale,
		lat: dec,
		lng: wrap(ra - sw.sidtime(t) * 15 + 180) - 180
	};
}
export function circumstances40(sw, entry, geo) {
	const { event, mid } = entry,
		{ tret, retFlag } = event;
	const kind = retFlag & 4 ? 'Total' : retFlag & 16 ? 'Partial' : 'Penumbral';
	const labels = ['Max', '', 'U1', 'U4', 'U2', 'U3', 'P1', 'P4'];
	const contacts = Array.from(tret.slice(0, 8), (jd, i) => ({ jd, label: labels[i] }))
		.filter((e) => e.jd > 0 && e.label)
		.sort((a, b) => a.jd - b.jd);
	for (const e of contacts) {
		Object.assign(e, offset40(sw, e.jd));
		if (geo) e.alt = sw.azalt(e.jd, 0, geo, 0, 15, sw.calc_ut(e.jd, 1, 2)).trueAltitude;
	}
	const first = tret[6],
		last = tret[7];
	const path = Array.from({ length: 81 }, (_, i) => offset40(sw, first + ((last - first) * i) / 80));
	const center = offset40(sw, mid),
		sep = Math.hypot(center.x, center.y);
	const { attr } = sw.lun_eclipse_how(mid, 2, [center.lng, center.lat, 0]);
	// Magnitude is overlap measured along the line of centres in lunar diameters.
	const penumbra = sep + 2 * attr[1] - 1;
	const umbra =
		attr[0] > 0
			? sep + 2 * attr[0] - 1
			: penumbra - (2 * sw.calc_ut(mid, 1, 2)[2] * 695700) / (sw.calc_ut(mid, 0, 2)[2] * 1737.4);
	const minutes = Math.round(
		1440 * (kind === 'Total' ? tret[5] - tret[4] : kind === 'Partial' ? tret[3] - tret[2] : last - first)
	);
	return { ...entry, kind, contacts, first, last, path, umbra, penumbra, minutes };
}
const relief40 = new Map();
// A deterministic illustrative surface. Lighting follows the Moon-to-Sun direction.
function relief(n) {
	if (relief40.has(n)) return relief40.get(n);
	const map = new Float32Array(n * n);
	let seed = 17;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	for (let i = 0; i < map.length; i++) map[i] = 0.86 + 0.14 * random();
	for (let k = 0; k < 1000; k++) {
		const radius = n * (k < 19 ? 0.045 + 0.092 * random() : 0.001 + 0.025 * random() ** 3);
		const a = random() * n,
			b = random() * n;
		for (let y = Math.max(0, Math.floor(b - radius)); y <= Math.min(n - 1, b + radius); y++)
			for (let x = Math.max(0, Math.floor(a - radius)); x <= Math.min(n - 1, a + radius); x++) {
				const r = Math.hypot(x - a, y - b) / radius;
				if (r < 1) map[y * n + x] *= k < 19 ? 1 - 0.32 * (1 - r * r) : r > 0.8 ? 1.18 : 0.84;
			}
	}
	if (relief40.size >= 3) relief40.clear();
	relief40.set(n, map);
	return map;
}
export function disk40(canvas, { phase, dark, roll, tilt, hover }) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		dpr = globalThis.devicePixelRatio || 1;
	if (!w || !h) return () => -1;
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	const c = canvas.getContext('2d'),
		cx = w / 2,
		cy = h / 2,
		r = Math.min(w * 0.33, h * 0.37);
	c.scale(dpr, dpr);
	const glow = c.createRadialGradient(cx, cy, r * 0.55, cx, cy, r * 1.5);
	glow.addColorStop(0, dark ? '#394b78' : '#e3c798');
	glow.addColorStop(1, dark ? '#090e1d' : '#fffaf0');
	c.fillStyle = glow;
	c.fillRect(0, 0, w, h);
	const gold = dark ? '#f5cf89' : '#885418',
		rx = Math.min(w * 0.445, h * 0.56),
		ry = rx * Math.sin(tilt * D) * 0.71;
	c.strokeStyle = gold;
	c.lineWidth = 1;
	const arc = (a, b) => {
		c.beginPath();
		c.ellipse(cx, cy, rx, ry, 0, a, b);
		c.stroke();
	};
	c.globalAlpha = 0.62;
	arc(Math.PI, 2 * Math.PI);
	const n = Math.min(620, Math.ceil(2 * r * dpr)),
		map = relief(n);
	const sprite = document.createElement('canvas');
	sprite.width = sprite.height = n;
	const ctx = sprite.getContext('2d'),
		img = ctx.createImageData(n, n);
	const z = 2 * phase.lit - 1,
		s = Math.sqrt(Math.max(0, 1 - z * z)),
		nx = -Math.sin(phase.pa) * s,
		ny = -Math.cos(phase.pa) * s;
	for (let i = 0; i < map.length; i++) {
		const x = (((i % n) + 0.5) * 2) / n - 1,
			y = ((Math.floor(i / n) + 0.5) * 2) / n - 1,
			v = 1 - x * x - y * y;
		if (v < 0) continue;
		const light = Math.sqrt(Math.max(0, x * nx + y * ny + Math.sqrt(v) * z)) * map[i];
		const rim = Math.pow(1 - v, 60),
			k = i * 4;
		img.data[k] = 25 + 220 * light + 68 * rim;
		img.data[k + 1] = 34 + 208 * light + 75 * rim;
		img.data[k + 2] = 58 + 173 * light + 90 * rim;
		img.data[k + 3] = 255;
	}
	ctx.putImageData(img, 0, 0);
	c.save();
	c.translate(cx, cy);
	c.rotate(roll * D);
	c.globalAlpha = 1;
	c.drawImage(sprite, -r, -r, 2 * r, 2 * r);
	c.restore();
	c.globalAlpha = 0.7;
	arc(0, Math.PI);
	c.globalAlpha = 1;
	c.font = '16px "Apple Symbols",serif';
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	const points = [0, 1, 2, 3].map((i) => {
		const a = (i * 90 - 90) * D,
			x = cx + rx * Math.cos(a),
			y = cy + ry * Math.sin(a);
		c.fillStyle = hover === i ? gold : dark ? '#10182e' : '#fffaf0';
		c.beginPath();
		c.arc(x, y, 11, 0, 7);
		c.fill();
		c.stroke();
		c.fillStyle = hover === i ? '#1a223a' : gold;
		c.fillText(['●', '◐', '○', '◑'][i], x, y);
		return [x, y];
	});
	const a = (phase.angle - 90) * D;
	c.fillStyle = gold;
	c.beginPath();
	c.arc(cx + rx * Math.cos(a), cy + ry * Math.sin(a), 4, 0, 7);
	c.fill();
	return (x, y) => points.findIndex(([a, b]) => Math.hypot(x - a, y - b) < 15);
}
