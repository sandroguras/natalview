const month = 27.321661;
const angle = (x) => ((((x + 180) % 360) + 360) % 360) - 180;

export function cycles47(birth, at, calc) {
	const phase = (t) => calc(t, 1)[0] - calc(t, 0)[0];
	const initial = phase(birth),
		end = phase(at);
	const unwrap = (degrees, period) => degrees / 360 + Math.round((at - birth) / period - degrees / 360);
	const turns = unwrap(calc(at, 1, 34)[0] - calc(birth, 1, 34)[0], month);
	const half = (x) => Math.floor(x / 180 + 1e-7);
	return {
		orbits: Math.trunc(turns),
		rungs: half(initial + 360 * unwrap(end - initial, 29.53058885)) - half(initial)
	};
}

// Solve for successive elongations of 0° and 180° or latitude crossings.
export function events47(start, end, calc, nodes) {
	const step = nodes ? 13.60611 : 14.765294;
	const phase = (t) => calc(t, 1)[0] - calc(t, 0)[0];
	const result = [];
	let t = start;
	if (nodes) {
		const lat = calc(t, 1)[1];
		t -= (Math.atan2(lat, ((calc(t + 0.01, 1)[1] - lat) * step) / (Math.PI * 0.01)) * step) / Math.PI;
	} else t -= (angle(phase(t)) * step) / 180;
	for (t -= step; t <= end + 3; t += step) {
		for (let i = 0; i < 8; i++) {
			const error = (x) => (nodes ? calc(x, 1)[1] : angle(2 * phase(x)) / 2);
			const y = error(t);
			if (Math.abs(y) < 1e-7) break;
			t -= (0.01 * y) / (error(t + 0.01) - y);
		}
		if (t >= start && t <= end)
			result.push({
				jd: t,
				lon: calc(t, nodes ? 1 : 0)[0],
				full: nodes ? calc(t + 0.01, 1)[1] < 0 : Math.abs(angle(phase(t))) > 90
			});
	}
	return result;
}

export function orbit47(jd, calc) {
	const points = Array.from({ length: 81 }, (_, i) => calc(jd + ((i - 40) * month) / 80, 1).slice(0, 3));
	return { jd, points };
}

export function weave47(canvas, { at, born, tracks, roll, tilt, dark, hover, signs, node }) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		d = globalThis.devicePixelRatio || 1;
	canvas.width = w * d;
	canvas.height = h * d;
	const ctx = canvas.getContext('2d');
	ctx.scale(d, d);
	ctx.translate(w / 2, h * 0.48);
	const rad = Math.PI / 180,
		a = tilt * rad,
		r = Math.min(w * 0.373, h * 0.359);
	const gold = dark ? '#ffd17f' : '#a35b00',
		blue = dark ? '#88b9ff' : '#37699c',
		rose = dark ? '#fa84aa' : '#b23365';
	function project([lon, lat, dist], lift = 0) {
		const u = (lon + roll) * rad,
			v = lat * 4 * rad,
			k = (r * dist) / 0.00257;
		return [
			-k * Math.cos(u) * Math.cos(v),
			k * (Math.sin(u) * Math.cos(v) * Math.sin(a) - Math.sin(v) * Math.cos(a)) + lift
		];
	}
	const ring = (u, k) => project([u, 0, k * 0.00257], r * 0.19 * Math.cos(a));
	function line(points, color, width, alpha) {
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.beginPath();
		points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	function dot([x, y], color, size) {
		ctx.fillStyle = color;
		ctx.shadowColor = color;
		ctx.shadowBlur = 9;
		ctx.beginPath();
		ctx.arc(x, y, size, 0, Math.PI * 2);
		ctx.fill();
		ctx.shadowBlur = 0;
	}
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.font = Math.max(11, r * 0.1) + 'px sans-serif';
	for (let i = 0; i < 360; i += 30) {
		line(
			Array.from({ length: 17 }, (_, j) => ring(i + (j * 30) / 16, 1.15)),
			gold,
			1,
			0.5
		);
		line([ring(i, 1.12), ring(i, 1.18)], gold, 1, 0.6);
		ctx.fillStyle = gold;
		ctx.fillText(signs[i / 30] + '\ufe0e', ...ring(i + 15, 1.26));
	}
	const paths = tracks.map((track) => track.points.map((pt) => project(pt)));
	paths.forEach((path, i) => line(path, blue, i === hover ? 2 : 0.8, i === hover ? 1 : 0.23));
	line([project([node + 180, 0, 0.00285]), project([node, 0, 0.00285])], blue, 1, 0.7);
	ctx.fillStyle = blue;
	ctx.fillText('☊', ...project([node, 0, 0.003]));
	dot([0, 0], blue, Math.max(5, r * 0.055));
	for (const [track, color] of [
		[born, rose],
		[at, gold]
	]) {
		const path = track.points.map((pt) => project(pt));
		line(path, color, 5, 0.14);
		line(path, color, 1.8, 0.98);
		dot(path[40], color, 4);
	}
	return (x, y) => {
		let best = 7,
			index = -1;
		paths.forEach((points, i) => {
			for (const [u, v] of points) {
				const distance = Math.hypot(x - w / 2 - u, y - h * 0.48 - v);
				if (distance < best) {
					best = distance;
					index = i;
				}
			}
		});
		return index;
	};
}
