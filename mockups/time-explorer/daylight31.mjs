// Orthographic projection of a unit sky hemisphere. Azimuth starts at north.
export function domePoint31(az, alt, roll, tilt) {
	const r = Math.PI / 180,
		a = (az + roll) * r,
		k = Math.cos(alt * r);
	return [k * Math.sin(a), -k * Math.cos(a) * Math.sin(tilt * r) - Math.sin(alt * r) * Math.cos(tilt * r)];
}

export function daylight31(canvas, paths, today, sun, roll, tilt, dark) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight;
	if (!w || !h) return;
	const scale = Math.min(2, devicePixelRatio);
	canvas.width = w * scale;
	canvas.height = h * scale;
	const c = canvas.getContext('2d');
	c.scale(scale, scale);
	const ink = dark ? '#d7dff8' : '#504361',
		gold = dark ? '#ffce7c' : '#93551a',
		blue = dark ? '#9bbcff' : '#39608c';
	const R = Math.min(w * 0.425, (h - 46) / (1 + Math.sin((tilt * Math.PI) / 180)));
	const x = w / 2,
		y = h / 2 + (R * (1 - Math.sin((tilt * Math.PI) / 180))) / 2;
	function point(az, alt) {
		const [a, b] = domePoint31(az, alt, roll, tilt);
		return [x + R * a, y + R * b];
	}
	function stroke(points, color, opacity, width) {
		c.beginPath();
		let pen = false;
		for (const [az, alt] of points) {
			if (alt < -0.85) {
				pen = false;
				continue;
			}
			const [u, v] = point(az, Math.max(0, alt));
			if (pen) c.lineTo(u, v);
			else c.moveTo(u, v);
			pen = true;
		}
		c.globalAlpha = opacity;
		c.strokeStyle = color;
		c.lineWidth = width;
		c.stroke();
		c.globalAlpha = 1;
	}
	const ring = (alt) => Array.from({ length: 121 }, (_, i) => [i * 3, alt]);
	const haze = c.createRadialGradient(x, y, 0, x, y, R);
	haze.addColorStop(0, dark ? '#6260a635' : '#bfa46e28');
	haze.addColorStop(1, 'transparent');
	c.fillStyle = haze;
	c.fillRect(0, 0, w, h);
	for (const alt of [15, 30, 45, 60, 75]) stroke(ring(alt), ink, 0.12, 0.8);
	for (let a = 0; a < 360; a += 30)
		stroke(
			Array.from({ length: 31 }, (_, i) => [a, i * 3]),
			ink,
			0.16,
			0.8
		);
	for (let a = 0; a < 360; a += 3)
		stroke(
			[
				[a, 0],
				[a, a % 30 ? 1 : 3]
			],
			ink,
			0.5,
			0.8
		);
	stroke(ring(0), ink, 0.85, 1.3);
	c.font = '12px Plex, monospace';
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	c.fillStyle = ink;
	for (const [i, label] of ['N', 'E', 'S', 'W'].entries()) {
		const [u, v] = point(i * 90, 0);
		c.fillText(label, u + (u - x) * 0.08, v + (v - y) * 0.08 + Math.sign(v - y) * 6);
	}
	paths.forEach((path, i) => stroke(path, i < 2 ? blue : ink, i < 2 ? 0.85 : 0.17, i < 2 ? 1.5 : 0.7));
	c.shadowColor = gold;
	c.shadowBlur = 7;
	stroke(today, gold, 1, 2.4);
	for (const [az, alt] of [today.find((q) => q[1] >= -0.85), today.findLast((q) => q[1] >= -0.85)].filter(Boolean)) {
		if (alt > 4) continue;
		c.beginPath();
		c.arc(...point(az, 0), 3, 0, 2 * Math.PI);
		c.fillStyle = gold;
		c.fill();
	}
	if (sun[1] >= -0.85) {
		const [u, v] = point(sun[0], Math.max(0, sun[1]));
		c.beginPath();
		c.moveTo(x, y);
		c.lineTo(u, v);
		c.strokeStyle = gold;
		c.lineWidth = 1;
		c.stroke();
		c.shadowBlur = 16;
		c.beginPath();
		c.arc(u, v, 5, 0, 2 * Math.PI);
		c.fillStyle = gold;
		c.fill();
	}
}

export function strip31(canvas, days, index, dark) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight;
	if (!w || !h) return;
	const scale = Math.min(2, devicePixelRatio);
	canvas.width = w * scale;
	canvas.height = h * scale;
	const c = canvas.getContext('2d');
	c.scale(scale, scale);
	const dx = w / days.length;
	c.fillStyle = dark ? '#242849' : '#d6ddec';
	c.fillRect(0, 0, w, h);
	const fill = c.createLinearGradient(0, 0, 0, h);
	fill.addColorStop(0, '#bf6765');
	fill.addColorStop(0.5, '#ffe1a1');
	fill.addColorStop(1, '#bf6765');
	days.forEach(({ bands, date }, i) => {
		c.fillStyle = fill;
		for (const [a, b] of bands) c.fillRect(dx * i, (a * h) / 24, dx + 0.6, ((b - a) * h) / 24);
		if (date.endsWith('-01')) {
			c.fillStyle = '#53618088';
			c.fillRect(i * dx, 0, 1, h);
		}
	});
	c.fillStyle = '#101124';
	c.fillRect(index * dx - 1, 0, 3, h);
	c.fillStyle = 'white';
	c.fillRect(index * dx, 0, 1, h);
}
