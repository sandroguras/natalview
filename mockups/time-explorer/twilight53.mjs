const rad = Math.PI / 180;
const horizontal = (sw, t, geo, v) => {
	const q = sw.azalt(t, 0, geo, 0, 15, v);
	return { az: (q.azimuth + 180) % 360, alt: q.trueAltitude };
};
export function starSky53(sw, t, geo, star) {
	const v = sw.fixstar2_ut(',' + star.id, t, 2);
	return { ...star, ...horizontal(sw, t, geo, v) };
}
export function helio53(sw, t, geo, star, evening = false) {
	// Reserve space for Swiss's writable star designation. Standard sea level,
	// 15 Celsius, 40% humidity and a standard unaided observer.
	const id = (',' + star.id).padEnd(256, '\0');
	const event = sw.heliacal_ut(t, geo, [1013.25, 15, 40, 0], [36, 1, 0, 0, 0, 0], id, evening ? 2 : 1, 2);
	if (!event) return null;
	const [start, peak, end] = event;
	if (!(start >= t && start <= peak && peak <= end && end <= t + 370)) return null;
	const trail = Array.from({ length: 25 }, (_, i) => starSky53(sw, peak + (i - 12) / 288, geo, star));
	return { start, peak, end, source: trail[12], trail };
}
export function solarDay53(jd, lon) {
	return Math.floor(jd + lon / 360 - 0.5) + 0.5 - lon / 360;
}
export function twilight53(sw, day, geo, evening = false, depression = 18) {
	// Search the local mean solar day. Never substitute a later season during polar day.
	const t = sw.rise_trans_true_hor(day, 0, '', 2, (evening ? 2 : 1) | 256 | 512, geo, 0, 15, -depression)?.[0];
	if (!(t >= day && t < day + 1)) return null;
	const lon = sw.calc_ut(t, 0, 2)[0];
	const at = (d) => horizontal(sw, t, geo, [lon + (evening ? d : -d), 0, 1]);
	const sun = at(0),
		quarter = at(90),
		tip = at(60);
	// On the ecliptic sin(altitude) is sinusoidal in longitude. Its amplitude
	// is the sine of the inclination of that great circle to the horizon.
	const angle = Math.asin(Math.min(1, Math.hypot(Math.sin(sun.alt * rad), Math.sin(quarter.alt * rad)))) / rad;
	const moon = horizontal(sw, t, geo, sw.calc_ut(t, 1, 2));
	return { day, t, lon, sun, tip, angle, moon };
}
export function plume53(sw, view, geo, evening) {
	if (!view) return [];
	// Keep the endpoints identical to the calculated view even after other epochs have been evaluated.
	return Array.from({ length: 61 }, (_, i) =>
		i === 0 ? view.sun : i === 60 ? view.tip : horizontal(sw, view.t, geo, [view.lon + (evening ? i : -i), 0, 1])
	);
}
export function months53(sw, year, geo, evening, depression) {
	const months = Array.from({ length: 12 }, (_, i) => {
		const day = Date.UTC(year, i, 15) / 86400000 + 2440587.5 - geo[0] / 360;
		return twilight53(sw, day, geo, evening, depression);
	});
	const best = months.reduce((a, q) => (q && q.tip.alt > 0 && (!a || q.angle > a.angle) ? q : a), null);
	return { months, best };
}
export function moonless53(sw, day, geo, evening, depression) {
	for (let i = 1; i <= 31; i++) {
		const q = twilight53(sw, day + i, geo, evening, depression);
		// Use a one-degree margin for lunar parallax and the apparent limb.
		if (q && q.tip.alt > 0 && q.moon.alt < -1) return q;
	}
	return null;
}
export function smooth53(canvas, from, to, paint, animated = true) {
	let frame;
	const finish = () => {
		if (frame !== undefined) cancelAnimationFrame(frame);
	};
	if (!animated || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
		paint(to);
		return finish;
	}
	const start = performance.now();
	const delta = ((((to.roll - from.roll) % 360) + 540) % 360) - 180;
	const step = (now) => {
		if (!canvas.isConnected) return;
		const u = Math.min(1, Math.max(0, (now - start) / 420)),
			k = u * u * (3 - 2 * u);
		paint(
			u === 1
				? to
				: {
						roll: from.roll + delta * k,
						tilt: from.tilt + (to.tilt - from.tilt) * k,
						range: from.range * (to.range / from.range) ** k
					}
		);
		if (u < 1) frame = requestAnimationFrame(step);
	};
	frame = requestAnimationFrame(step);
	return finish;
}
