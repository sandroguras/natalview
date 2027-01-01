// Map a complete sidereal rising cycle to a turn. Use elapsed time, so a
// repeated civil hour during a daylight-saving transition has two positions.
export function check43(rows, at, minutes, adjacent = []) {
	const row = rows?.find((q) => at >= q.at && at < q.end);
	if (!row) return null;
	const before = (at - row.at) * 1440,
		after = (row.end - at) * 1440;
	const period = rows.at(-1).end - rows[0].at;
	const possible = rows
		.filter((q) =>
			(adjacent.length ? [0] : [-period, 0, period]).some(
				(shift) => q.end + shift > at - minutes / 1440 && q.at + shift <= at + minutes / 1440
			)
		)
		.map((q) => q.index);
	for (const q of adjacent) {
		if (q.end > at - minutes / 1440 && q.at <= at + minutes / 1440 && !possible.includes(q.index))
			possible.push(q.index);
	}
	possible.sort((a, b) => a - b);
	return { row, before, after, possible, period };
}

export function delta43(a, b) {
	return ((b - a + 540) % 360) - 180;
}

export function hour43(canvas, { rows, at, margin, labels, signs, lat, lng, land, dark, interval }) {
	const ctx = canvas.getContext('2d'),
		w = canvas.clientWidth,
		h = canvas.clientHeight,
		dpr = Math.min(3, globalThis.devicePixelRatio || 1);
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	ctx.scale(dpr, dpr);
	const x = w / 2,
		y = h / 2,
		r = Math.min(w, h) * 0.475,
		tau = 2 * Math.PI,
		rad = tau / 360;
	const gold = dark ? '#ffd28a' : '#8b510c',
		ink = dark ? '#d3e1ff' : '#383956',
		rose = dark ? '#ff8194' : '#ac3245',
		sea = dark ? '#182954' : '#e1e9fa';
	const start = rows[0].at,
		{ row, possible, period } = interval ?? check43(rows, at, margin);
	const angle = (t) => Math.PI + ((t - start) * tau) / period;
	const point = (a, d) => [x + r * d * Math.cos(a), y + r * d * Math.sin(a)];
	function arc(d, a, b, color, width = 1, alpha = 1) {
		ctx.beginPath();
		ctx.arc(x, y, r * d, a, b);
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.globalAlpha = alpha;
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	function ray(a, from, to, color, width = 1) {
		ctx.beginPath();
		ctx.moveTo(...point(a, from));
		ctx.lineTo(...point(a, to));
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
	}
	ctx.textBaseline = 'middle';
	ctx.textAlign = 'center';
	for (const q of rows) {
		const a = angle(q.at),
			b = angle(q.end),
			current = q === row,
			maybe = possible.includes(q.index);
		const color = current ? gold : maybe ? rose : ink;
		arc(0.72, a, b, color, r * 0.175, current ? 0.28 : maybe ? 0.19 : 0.055);
		ray(a, 0.625, 0.81, color);
		if (current || maybe) ray(a, 0.33, 0.625, color);
		if ((b - a) * r * 0.72 > 13) {
			ctx.fillStyle = color;
			ctx.font = Math.max(13, Math.min(22, r * 0.1)) + 'px serif';
			ctx.fillText(signs[q.index], ...point((a + b) / 2, 0.72));
		}
	}
	for (const d of [0.63, 0.81, 1]) arc(d, 0, tau, ink, 1, 0.45);
	for (const item of labels) ray(angle(item.at), 0.95, 1, ink);
	ctx.font = Math.max(10, Math.min(14, r * 0.067)) + 'px monospace';
	ctx.fillStyle = ink;
	for (const [i, label] of labels.entries()) {
		if (i % (r < 128 ? 3 : r < 200 ? 2 : 1)) continue;
		ctx.fillText(label.text, ...point(angle(label.at), 0.89));
	}
	const a = angle(at),
		span = ((margin / 1440) * tau) / period;
	arc(0.59, a - span, a + span, rose, Math.max(3, r * 0.035));
	for (const t of [row.at, row.end]) ray(angle(t), 0.34, 0.82, gold, 1.6);
	ctx.shadowColor = gold;
	ctx.shadowBlur = 8;
	ray(a, 0.33, 0.625, gold, 2.5);
	ray(a, 0.955, 1.04, gold, 2.5);
	ctx.shadowBlur = 0;
	// Orthographic Earth centred on the chart coordinates.
	const radius = 0.345 * r,
		s = Math.sin(lat * rad),
		c = Math.cos(lat * rad);
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, tau);
	ctx.fillStyle = sea;
	ctx.fill();
	function trace(line, color, width) {
		ctx.beginPath();
		let pen = false;
		for (const [lo, la] of line) {
			const u = (lo - lng) * rad,
				v = la * rad,
				k = Math.cos(v) * Math.cos(u);
			if (c * k + s * Math.sin(v) < 0) {
				pen = false;
				continue;
			}
			const px = x + radius * Math.cos(v) * Math.sin(u),
				py = y - radius * (c * Math.sin(v) - s * k);
			if (pen) ctx.lineTo(px, py);
			else ctx.moveTo(px, py);
			pen = true;
		}
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
	}
	ctx.globalAlpha = 0.22;
	for (let i = -180; i < 180; i += 30)
		trace(
			Array.from({ length: 61 }, (_, j) => [i, j * 3 - 90]),
			ink,
			0.65
		);
	for (let i = -60; i <= 60; i += 30)
		trace(
			Array.from({ length: 121 }, (_, j) => [j * 3 - 180, i]),
			ink,
			0.65
		);
	ctx.globalAlpha = 0.9;
	for (const line of land) trace(line, ink, 0.82);
	ctx.globalAlpha = 1;
	arc(0.345, 0, tau, ink, 1, 0.65);
	arc(0.017, 0, tau, gold, 3);
	return (px, py) => {
		const d = Math.hypot(px - x, py - y) / r;
		if (d < 0.38 || d > 1.08) return null;
		return start + (period * ((Math.atan2(py - y, px - x) + Math.PI) % tau)) / tau;
	};
}
