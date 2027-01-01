// Approximate mean orbital periods in days, in the explorer's planet order.
// The Sun uses the Earth's year and the Moon uses the synodic month.
const days = [365.256, 29.530589, 87.969, 224.701, 686.98, 4332.59, 10759.22, 30688.5, 60182, 90560];
export const hz48 = days.map((period) => {
	let f = 1 / (period * 86400);
	while (f < 8) f *= 2;
	return f;
});
const tau = 2 * Math.PI;
const sample = (i, lon, t) => Math.sin(tau * (lon / 360 + t * hz48[i]));
export function sum48(lons, t) {
	let sum = 0;
	for (let i = 0; i < lons.length; i++) sum += sample(i, lons[i], t);
	return sum / lons.length;
}

// Search a 60-second window in 5 ms steps, refining the strongest excursion.
export function scan48(lons) {
	const trace = new Float32Array(12001);
	let peak = 0;
	for (let i = 0; i < trace.length; i++) {
		trace[i] = sum48(lons, i / 200);
		if (Math.abs(trace[i]) > Math.abs(trace[peak])) peak = i;
	}
	let best = peak * 5;
	for (let ms = Math.max(0, best - 4); ms <= Math.min(60000, peak * 5 + 4); ms++)
		if (Math.abs(sum48(lons, ms / 1000)) > Math.abs(sum48(lons, best / 1000))) best = ms;
	return { trace, peak: best / 1000 };
}

export function waves48(canvas, { lons, scan, dark, colors, glyphs, selected, hover, time, combined, roll, tilt }) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		d = globalThis.devicePixelRatio || 1;
	canvas.width = w * d;
	canvas.height = h * d;
	const c = canvas.getContext('2d');
	c.scale(d, d);
	const gold = dark ? '#ffd898' : '#855518',
		ink = dark ? '#ced4ef' : '#42495f',
		lavender = dark ? '#cdabff' : '#7850a0';
	const margin = 15,
		width = w - 2 * margin,
		axis = h * 0.19,
		amp = h * 0.135;
	function line(points, color, size = 1, alpha = 1) {
		c.strokeStyle = color;
		c.lineWidth = size;
		c.globalAlpha = alpha;
		c.beginPath();
		points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
		c.stroke();
		c.globalAlpha = 1;
	}
	function label(text, x, y, color = ink, size = 11) {
		c.fillStyle = color;
		c.font = size + 'px Plex, sans-serif';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.fillText(text, x, y);
	}
	// Preserve both extremes at every pixel instead of aliasing fast cycles.
	for (let j = 0; j < width; j++) {
		let low = 1,
			high = -1;
		for (let i = Math.floor((j * 12000) / width); i <= Math.ceil(((j + 1) * 12000) / width); i++) {
			low = Math.min(low, scan.trace[i]);
			high = Math.max(high, scan.trace[i]);
		}
		line(
			[
				[margin + j, axis - low * amp],
				[margin + j, axis - high * amp]
			],
			lavender,
			1,
			0.8
		);
	}
	for (let t = 0; t <= 60; t += 15) {
		const x = margin + (width * t) / 60;
		line(
			[
				[x, axis - amp],
				[x, axis + amp]
			],
			ink,
			1,
			0.2
		);
		label(t + 's', x, axis + amp + 9);
	}
	const cursor = margin + (time / 60) * width;
	line(
		[
			[cursor, axis - amp],
			[cursor, axis + amp]
		],
		gold,
		1.6
	);
	label(time.toFixed(3) + ' s', Math.max(36, Math.min(w - 36, cursor)), 10, gold);
	const sorted = hz48.map((_, i) => i).sort((a, b) => hz48[a] - hz48[b]);
	const focus = hover >= 0 ? hover : selected;
	const height = h * 0.53;
	const skew = combined ? 0 : width * 0.17 * Math.cos((roll * Math.PI) / 180);
	const run = width - Math.abs(skew) - 26;
	const spread = combined ? 0 : height * (0.55 + (0.4 * tilt) / 80);
	const mid = h * 0.695;
	const hits = [];
	const steps = Math.max(160, Math.ceil(run));
	const start = time - 0.5;
	for (const [k, i] of sorted.entries()) {
		const y = mid + spread * (k / 9 - 0.5),
			x = margin + (Math.abs(skew) / 2 + skew * (0.5 - k / 9));
		const strength = combined ? height * 0.4 : height * 0.062;
		const points = Array.from({ length: steps + 1 }, (_, j) => [
			x + (run * j) / steps,
			y - strength * sample(i, lons[i], start + j / steps)
		]);
		hits.push({ points, i, y0: y });
		if (!combined) {
			line(
				[
					[x, y],
					[x + run, y]
				],
				ink,
				1,
				0.19
			);
			label(glyphs[i], x + run + 14, y, colors[i], Math.min(16, spread / 9 + 1));
		}
		const active = i === focus;
		if (active) line(points, colors[i], 5, 0.22);
		line(points, colors[i], active ? 2 : 1, active ? 1 : combined ? 0.22 : focus >= 0 ? 0.48 : 0.86);
	}
	if (combined) {
		const path = Array.from({ length: steps + 1 }, (_, j) => [
			margin + (run * j) / steps,
			mid - height * 0.4 * sum48(lons, start + j / steps)
		]);
		line(path, gold, 5, 0.14);
		line(path, gold, 1.8);
	}
	line(
		[
			[margin + (Math.abs(skew) + skew + run) / 2, mid - height * 0.49],
			[margin + (Math.abs(skew) - skew + run) / 2, mid + height * 0.49]
		],
		gold,
		1,
		0.7
	);
	return (x, y) => {
		if (y <= axis + amp + 15) return 10 + Math.round(60000 * Math.max(0, Math.min(1, (x - margin) / width)));
		let nearest = 12,
			index = -1;
		for (const { points, i, y0 } of hits) {
			const j = Math.round(((x - points[0][0]) / run) * steps);
			const pt = points[j] ?? (j > steps && !combined ? [points.at(-1)[0] + 14, y0] : null);
			if (!pt) continue;
			const distance = Math.hypot(x - pt[0], y - pt[1]);
			if (distance < nearest) {
				nearest = distance;
				index = i;
			}
		}
		return index;
	};
}
