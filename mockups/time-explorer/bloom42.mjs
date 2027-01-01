// Each harmonic folds equally spaced longitudes onto one direction.
// Keep the mean vector in Cartesian form so cancellation needs no special angle.
export function harmonics42(planets) {
	return Array.from({ length: 24 }, (_, j) => {
		const order = j + 1,
			angles = planets.map((p) => (p.lon * order) % 360);
		const average = (f) => angles.reduce((v, a) => v + f((a * Math.PI) / 180), 0) / angles.length;
		const x = average(Math.cos),
			y = average(Math.sin);
		return { order, angles, strength: Math.min(1, Math.hypot(x, y)), x, y };
	});
}
export function bloom42(canvas, { dark, planets, roll, tilt, selected, hover, signs, series, order }) {
	const ctx = canvas.getContext('2d'),
		w = canvas.clientWidth,
		h = canvas.clientHeight,
		dpr = globalThis.devicePixelRatio || 1;
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	ctx.scale(dpr, dpr);
	const gold = dark ? '#f4c47a' : '#88501f',
		ink = dark ? '#e2e9ff' : '#24283f',
		base = dark ? '#0c1429' : '#fff9eb';
	const rad = Math.PI / 180,
		squash = Math.sin(tilt * rad),
		r = Math.min(w * 0.47, h / (2 * squash + 1.05)),
		cx = w / 2,
		cy = h / 2 + r * 0.31;
	const pt = (a, d, z = 0) => [
		cx + r * d * Math.cos((a + roll) * rad),
		cy - r * (d * squash * Math.sin((a + roll) * rad) + z)
	];
	function path(points, c, alpha, width = 1) {
		ctx.strokeStyle = c;
		ctx.globalAlpha = alpha;
		ctx.lineWidth = width;
		ctx.beginPath();
		points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	function disc([x, y], radius, c) {
		ctx.fillStyle = c;
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, Math.PI * 2);
		ctx.fill();
	}
	const circle = (d, z = 0) => Array.from({ length: 121 }, (_, i) => pt(3 * i, d, z));
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	for (const d of [0.26, 0.83, 1]) path(circle(d), gold, 0.62);
	for (let i = 0; i < 120; i++)
		path([pt(i * 3, i % 10 ? 0.81 : 0.83), pt(i * 3, i % 10 ? 0.83 : 1)], gold, i % 10 ? 0.38 : 0.72);
	signs.forEach((name, i) => {
		ctx.fillStyle = ink;
		ctx.font = r > 230 ? '11px sans-serif' : '15px serif';
		ctx.fillText(r > 230 ? name : String.fromCodePoint(9800 + i) + '\ufe0e', ...pt(i * 30 + 15, 0.915));
	});
	const active = series[order - 1],
		focus = hover >= 0 ? hover : selected;
	// Each spoke is the mean vector of one order, stacked by harmonic number.
	const tip = (q) => [
		cx + r * 0.67 * (q.x * Math.cos(roll * rad) - q.y * Math.sin(roll * rad)),
		cy - r * (0.67 * squash * (q.x * Math.sin(roll * rad) + q.y * Math.cos(roll * rad)) + (0.87 * q.order) / 24)
	];
	const points = series.map(tip);
	for (const q of series) {
		if (q === active) continue;
		q.angles.forEach((angle, i) => {
			const end = pt(angle, 0.67, (0.87 * q.order) / 24);
			path([points[q.order - 1], end], planets[i].color, i === focus ? 0.26 : 0.085, 0.85);
		});
	}
	path(points, gold, 0.7);
	series.forEach((q, i) => {
		const origin = pt(0, 0, (0.87 * q.order) / 24);
		path([origin, points[i]], gold, q === active ? 1 : 0.38, q === active ? 2 : 1);
		disc(points[i], hover === planets.length + i ? 5 : q === active ? 4 : 2.4, q === active ? gold : ink);
	});
	const anchors = planets.map((p) => pt(p.lon, 0.74));
	const size = Math.max(10, Math.min(16, r * 0.078));
	const badges = [];
	planets.forEach((p, i) => {
		const a = anchors[i],
			b = pt(active.angles[i], 0.67, (0.87 * order) / 24);
		path([a, b, tip(active)], p.color, i === focus ? 0.98 : 0.44, i === focus ? 2 : 1);
		disc(b, 3, p.color);
		// Pack close conjunctions without moving the measured anchor.
		let loc = a;
		for (let k = 1; k < 120 && badges.some((q) => Math.hypot(q[0] - loc[0], q[1] - loc[1]) < 2 * size + 1); k++) {
			const radius = Math.sqrt(k) * size;
			loc = [
				Math.max(size, Math.min(w - size, a[0] + radius * Math.cos(k * 2.4))),
				Math.max(size, Math.min(h - size, a[1] + radius * Math.sin(k * 2.4)))
			];
		}
		badges.push(loc);
		path([a, loc], p.color, 0.9);
		disc(a, 3, p.color);
	});
	badges.forEach((loc, i) => {
		const p = planets[i];
		ctx.shadowBlur = i === focus ? 14 : 5;
		ctx.shadowColor = p.color;
		disc(loc, size, i === focus ? gold : p.color);
		ctx.shadowBlur = 0;
		disc(loc, size - (i === focus ? 2.5 : 1), base);
		ctx.fillStyle = p.color;
		ctx.font = size * 1.3 + 'px serif';
		ctx.fillText(p.glyph, ...loc);
	});
	return (x, y) => {
		const body = badges.findIndex(([a, b]) => Math.hypot(x - a, y - b) <= size + 2);
		if (body >= 0) return body;
		let best = 9,
			index = -1;
		points.forEach(([a, b], i) => {
			const d = Math.hypot(x - a, y - b);
			if (d < best) {
				best = d;
				index = planets.length + i;
			}
		});
		return index;
	};
}
