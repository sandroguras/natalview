const AU = 149597870.7,
	rad = Math.PI / 180;
export function daylight45(latitude, declination) {
	if (!Number.isFinite(latitude) || Math.abs(latitude) > 90) return null;
	const lat = latitude * rad,
		dec = declination * rad;
	const cosine = (Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec));
	return (Math.acos(Math.max(-1, Math.min(1, cosine))) * 1440) / Math.PI;
}

// Samples one day apart at the birth UTC time. Keep a growing cache so a
// playing timeline does not rebuild the entire lifespan on every frame.
export function lifetime45(sw, birth, latitude) {
	const days = [];
	const state = (t) => sw.calc_ut(t, 14, 2 | 8 | 16 | 32 | 256 | 4096);
	function knot(t) {
		const [x, y, , vx, vy, vz] = state(t);
		return { x, y, speed: Math.hypot(vx, vy, vz) * AU, dec: sw.calc_ut(t, 0, 2 | 2048)[1] };
	}
	let left, right;
	function through(end) {
		const count = Math.max(1, Math.floor(end - birth) + 1);
		for (let i = days.length; i < count; i++) {
			const jd = birth + i;
			// Short linear interpolation for daylight and speed. Interpolate orbital
			// angle on the short arc to avoid discontinuities at the zero meridian.
			if (i % 4 === 0) {
				left = right ?? knot(jd);
				right = knot(jd + 4);
			}
			const u = (i % 4) / 4,
				mix = (k) => left[k] + (right[k] - left[k]) * u;
			const speed = mix('speed'),
				prev = days.at(-1);
			const angle = Math.atan2(mix('y'), mix('x'));
			const step = prev ? Math.atan2(Math.sin(angle - prev.angle), Math.cos(angle - prev.angle)) : 0;
			days.push({
				jd,
				age: i / 365.2425,
				minutes: daylight45(latitude, mix('dec')),
				angle,
				speed,
				km: prev ? prev.km + (speed + prev.speed) / 2 : 0,
				turns: prev ? prev.turns + step / (2 * Math.PI) : 0
			});
		}
		return days;
	}
	return through;
}

export function road45(canvas, { roll, tilt, days, dark, selected, hover }) {
	const w = canvas.clientWidth,
		h = canvas.clientHeight,
		dpr = Math.min(globalThis.devicePixelRatio || 1, 3);
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	const ctx = canvas.getContext('2d');
	ctx.scale(dpr, dpr);
	const gold = dark ? '#ffcf74' : '#9b5614',
		ice = dark ? '#9ad6ff' : '#1b648c',
		ink = dark ? '#f0eaff' : '#28253f',
		rose = dark ? '#ff7fa0' : '#aa2646';
	const size = Math.min(w, h),
		a = roll * rad,
		b = tilt * rad;
	const last = days.length - 1,
		depth = Math.sin(b) * 0.65;
	const project = (u, v, t) => {
		const scale = (0.53 + t * 0.56) * size;
		const dx = (t - 0.5) * depth * size + u * scale * Math.cos(b) * 0.26,
			dy = v * scale * 0.26;
		return [w * 0.5 + dx * Math.cos(a) - dy * Math.sin(a), h * 0.5 + dy * Math.cos(a) + dx * Math.sin(a)];
	};
	const point = (i) => project(Math.cos(days[i].angle), -Math.sin(days[i].angle), last ? i / last : 0.5);
	function dot([x, y], r, c) {
		ctx.fillStyle = c;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
	}
	function line(points, color, width, alpha) {
		ctx.globalAlpha = alpha;
		ctx.beginPath();
		ctx.moveTo(...points[0]);
		for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
		ctx.lineWidth = width;
		ctx.strokeStyle = color;
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	const centre = (t) => project(0, 0, t);
	line([centre(0), centre(1)], gold, 1.3, 0.66);
	for (const t of [0, 0.25, 0.5, 0.75, 1]) {
		const ellipse = Array.from({ length: 101 }, (_, k) =>
			project(Math.cos((k * Math.PI) / 50), Math.sin((k * Math.PI) / 50), t)
		);
		line(ellipse, ink, 1, 0.18);
	}
	const points = [],
		indices = [];
	const step = Math.max(1, Math.min(10, Math.floor(last / 4000)));
	for (let i = 0; ; i = Math.min(i + step, last)) {
		points.push(point(i));
		indices.push(i);
		if (i === last) break;
	}
	const opacity = Math.max(0.12, Math.min(0.94, (32 * 365) / days.length));
	const split = indices.findIndex((i) => i >= selected);
	for (const [part, c] of [
		[points.slice(0, split + 1), ice],
		[points.slice(split), gold]
	]) {
		if (part.length < 2) continue;
		line(part, c, 4, opacity * 0.13);
		line(part, c, 1.25, opacity);
	}
	const t = last ? selected / last : 0.5,
		origin = centre(t),
		earth = point(selected);
	line([origin, earth], ink, 1.2, 0.8);
	const glow = ctx.createRadialGradient(...origin, 0, ...origin, size * 0.125);
	glow.addColorStop(0, '#fff4c8');
	glow.addColorStop(0.15, '#ffb646cc');
	glow.addColorStop(1, '#ffbd4700');
	dot(origin, size * 0.125, glow);
	dot(origin, size * 0.025, gold);
	ctx.shadowBlur = 10;
	ctx.shadowColor = ice;
	dot(earth, 7, ink);
	dot(earth, 5, ice);
	ctx.shadowBlur = 0;
	if (hover >= 0 && hover <= last) dot(point(hover), 5, rose);
	ctx.fillStyle = ink;
	ctx.font = '12px sans-serif';
	ctx.textAlign = 'center';
	const yearLabel = (i) => new Date((days[i].jd - 2440587.5) * 86400000).getUTCFullYear();
	ctx.fillText((days[0].age === 0 ? 'Birth · ' : '') + yearLabel(0) + ' – ' + yearLabel(last), w / 2, 15);
	ctx.fillText('Earth · ' + days[selected].turns.toFixed(2) + ' orbits', w / 2, h - 7);
	return (x, y) => {
		let best = 13,
			index = -1;
		function tryPoint(p, i) {
			const d = Math.hypot(p[0] - x, p[1] - y);
			if (d < best) {
				index = i;
				best = d;
			}
		}
		points.forEach((p, j) => tryPoint(p, indices[j]));
		if (index < 0) return -1;
		const k = index;
		for (let i = Math.max(0, k - step); i <= Math.min(last, k + step); i++) tryPoint(point(i), i);
		return index;
	};
}

// Anniversary instants keep the birth UTC time. For leap day births, use
// the final day of February in non-leap years.
export function milestones45(birth, limit) {
	const born = new Date(Math.round((birth - 2440587.5) * 86400000));
	const start = born.getUTCFullYear(),
		entries = [];
	for (let year = 1; ; year++) {
		const anniversary = new Date(born);
		anniversary.setUTCFullYear(start + year);
		if (anniversary.getUTCMonth() !== born.getUTCMonth()) anniversary.setUTCDate(0);
		const index = Math.round((anniversary - born) / 86400000);
		if (index > limit) break;
		entries.push({ index, label: 'Birthday ' + year });
	}
	for (let index = 1000; index <= limit; index += 1000)
		entries.push({ index, label: index.toLocaleString('en-GB') + ' days elapsed' });
	return entries.sort((a, b) => a.index - b.index);
}
