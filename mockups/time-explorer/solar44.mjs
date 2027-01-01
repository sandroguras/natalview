const radius44 = 695700,
	au44 = 149597870.7;
export const lines44 = [
	{ nm: 393.37, label: 'Ca K' },
	{ nm: 396.85, label: 'Ca H' },
	{ nm: 486.134, label: 'Hβ' },
	{ nm: 517.27, label: 'Mg' },
	{ nm: 518.362, label: 'Mg' },
	{ nm: 588.995, label: 'Na' },
	{ nm: 589.594, label: 'Na' },
	{ nm: 656.281, label: 'Hα' }
];

// swe_pheno_ut requires space for 20 doubles and an error string. The bundled
// JS convenience wrapper only reserves eight doubles.
export function light44(sw, jd, i) {
	if (sw.light) return sw.light(jd, i);
	const m = sw.SweModule,
		bytes = 20 * Float64Array.BYTES_PER_ELEMENT;
	const ptr = m._malloc(bytes + 256);
	if (!ptr) throw Error('Planetary light buffer unavailable');
	try {
		const result = m.ccall('swe_pheno_ut', 'number', Array(5).fill('number'), [jd, i, 2, ptr, ptr + bytes]);
		if (result < 0) return null;
		const [, lit, elongation, diameter, mag] = new Float64Array(m.HEAPF64.buffer, ptr, 5);
		return { lit: i === 0 ? 1 : lit, elongation, diameter: diameter * 3600, mag };
	} finally {
		m._free(ptr);
	}
}

export function solar44(sw, jd) {
	// Geometric barycentric J2000 ecliptic Cartesian coordinates in solar radii.
	const [x, y, z, vx, vy, vz] = sw.calc_ut(jd, 0, 2 | 16384 | 4096 | 16 | 32 | 256).map((n) => (n * au44) / radius44);
	return { jd, x, y, z, d: Math.hypot(x, y, z), slope: x * vx + y * vy + z * vz };
}

export function path44(sw, at, years, lo, hi) {
	const start = Math.max(lo, at - (years * 365.25) / 2),
		end = Math.min(hi, at + (years * 365.25) / 2);
	const samples = [],
		crossings = [];
	const step = years <= 20 ? 7 : 14;
	const bracket = (last, q) => {
		if (q.d >= 1 === last.d >= 1) return;
		let a = last.jd,
			b = q.jd;
		for (let k = 0; k < 28; k++) {
			const m = (a + b) / 2;
			if (solar44(sw, m).d >= 1 === last.d >= 1) a = m;
			else b = m;
		}
		crossings.push({ ...solar44(sw, b), out: q.d >= 1 });
	};
	for (let t = start; ; t = Math.min(t + step, end)) {
		const q = solar44(sw, t),
			last = samples.at(-1);
		if (last) {
			// A reversal of the radial velocity can hide two crossings in one interval.
			if (q.slope >= 0 !== last.slope >= 0) {
				let a = last.jd,
					b = t;
				for (let k = 0; k < 26; k++) {
					const m = (a + b) / 2;
					if (solar44(sw, m).slope >= 0 === last.slope >= 0) a = m;
					else b = m;
				}
				const extremum = solar44(sw, b);
				bracket(last, extremum);
				bracket(extremum, q);
			} else bracket(last, q);
		}
		samples.push(q);
		if (t === end) break;
	}
	return { start, end, samples, crossings };
}

export function dance44(canvas, { path, now, born, roll, tilt, dark, hover }) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		ctx = canvas.getContext('2d'),
		dpr = Math.min(3, globalThis.devicePixelRatio || 1);
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	ctx.scale(dpr, dpr);
	const a = (roll * Math.PI) / 180,
		b = (tilt * Math.PI) / 180,
		unit = Math.min(w, h) / 6.5;
	const gold = dark ? '#ffcd7a' : '#8f5205',
		ice = dark ? '#9bddff' : '#236281',
		pink = dark ? '#ff94ba' : '#b33457',
		ink = dark ? '#edf3ff' : '#342936';
	const pt = ({ x, y, z }) => [
		w / 2 + unit * (x * Math.cos(a) - y * Math.sin(a)),
		h / 2 - unit * ((x * Math.sin(a) + y * Math.cos(a)) * Math.sin(b) + z * Math.cos(b))
	];
	function dot([x, y], r, color) {
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, 2 * Math.PI);
		ctx.fill();
	}
	function stroke(points, color, width, alpha) {
		ctx.beginPath();
		ctx.moveTo(...points[0]);
		for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	for (let k = 1; k <= 3; k++) {
		const ring = Array.from({ length: 181 }, (_, i) =>
			pt({ x: k * Math.cos((i * Math.PI) / 90), y: k * Math.sin((i * Math.PI) / 90), z: 0 })
		);
		stroke(ring, ink, 1, k === 1 ? 0.32 : 0.12);
	}
	const points = path.samples.map(pt);
	const sun = pt(now);
	const fill = ctx.createRadialGradient(sun[0] - unit * 0.3, sun[1] - unit * 0.3, 0, ...sun, unit * 1.02);
	fill.addColorStop(0, dark ? '#ffecad5c' : '#ffdd7880');
	fill.addColorStop(0.93, '#ed9d2e33');
	fill.addColorStop(1, '#efad5800');
	dot(sun, unit, fill);
	for (let j = 0; j < 5; j++) {
		ctx.beginPath();
		ctx.ellipse(...sun, unit * (0.12 + j * 0.2), unit, -a, 0, 2 * Math.PI);
		ctx.strokeStyle = gold;
		ctx.globalAlpha = 0.26;
		ctx.stroke();
	}
	ctx.globalAlpha = 0.88;
	ctx.beginPath();
	ctx.arc(...sun, unit, 0, Math.PI * 2);
	ctx.stroke();
	ctx.globalAlpha = 1;
	// Separate past and future along the path, even when the loops overlap.
	const split = path.samples.findIndex((q) => q.jd >= now.jd);
	stroke([...points.slice(0, split), sun], gold, 1.65, 0.86);
	stroke([sun, ...points.slice(split)], ice, 1.4, 0.76);
	stroke([sun, [w / 2, h / 2]], ink, 1, 0.65);
	ctx.shadowBlur = 10;
	ctx.shadowColor = gold;
	dot(sun, 5, gold);
	ctx.shadowBlur = 0;
	const centre = [w / 2, h / 2];
	dot(centre, 4, ink);
	for (let i = 0; i < 4; i++) {
		const dx = Math.cos((i * Math.PI) / 2),
			dy = Math.sin((i * Math.PI) / 2);
		stroke(
			[
				[w / 2 + dx * 6, h / 2 + dy * 6],
				[w / 2 + dx * 13, h / 2 + dy * 13]
			],
			ink,
			1.5,
			1
		);
	}
	for (const q of path.crossings) dot(pt(q), 3.5, ink);
	if (born) dot(pt(born), 5, pink);
	if (points[hover]) dot(points[hover], 5, pink);
	ctx.fillStyle = ink;
	ctx.font = '12px sans-serif';
	ctx.textAlign = 'center';
	ctx.fillText('✦  Barycentre', w / 2, 16);
	const markers = [...path.crossings, ...(born ? [born] : [])].map(pt);
	return (x, y) => {
		const marker = markers.findIndex(([u, v]) => Math.hypot(x - u, y - v) < 6);
		if (marker >= 0) return points.length + marker;
		let best = 12,
			index = -1;
		points.forEach(([u, v], i) => {
			const d = Math.hypot(x - u, y - v);
			if (d < best) {
				index = i;
				best = d;
			}
		});
		return index;
	};
}
