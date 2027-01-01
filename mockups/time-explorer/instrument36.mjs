// Restrict the magnitude cut to Bayer stars. Swiss also lists reference poles and test objects.
export function bright36(q) {
	return q.mag <= 2 && /^[a-z]{2}(?:-\d+)?[A-Z][a-zA-Z]{2}$/.test(q.id);
}
// Stereographic projection from the opposite celestial pole. Local noon is up.
export function instrument36(sw, t, lat, lng, flags, stars = []) {
	const ramc = sw.houses_ex(t, 2, lat, lng, 'E').ascmc[2],
		eps = sw.calc_ut(t, -1, 2)[0];
	const offset = flags ? (sw.calc_ut(t, 0, 2)[0] - sw.calc_ut(t, 0, 2 | flags)[0] + 360) % 360 : 0;
	const d = Math.PI / 180,
		hemisphere = lat < 0 ? -1 : 1,
		scale = Math.tan(((90 - eps) * d) / 2);
	const project = (west, upper, north) => {
		if (1 + hemisphere * north < 1e-10) return { x: Infinity, y: Infinity };
		const k = scale / (1 + hemisphere * north);
		return { x: west * k, y: -upper * k };
	};
	const equator = (ra, dec) => {
		const ha = (ramc - ra) * d;
		return project(Math.sin(ha) * Math.cos(dec * d), Math.cos(ha) * Math.cos(dec * d), Math.sin(dec * d));
	};
	const gridPoint = (az, alt) => {
		const n = Math.cos(az * d) * Math.cos(alt * d),
			z = Math.sin(alt * d);
		return project(
			-Math.sin(az * d) * Math.cos(alt * d),
			z * Math.cos(lat * d) - n * Math.sin(lat * d),
			n * Math.cos(lat * d) + z * Math.sin(lat * d)
		);
	};
	const series = (length, f) => Array.from({ length }, (_, i) => f(i));
	const grid = [
		...series(6, (j) => series(181, (i) => gridPoint(i * 2, j * 15))),
		...series(12, (j) => series(46, (i) => gridPoint(j * 30, i * 2)))
	];
	const belt = series(360, (i) => {
		const angle = (i + offset) * d;
		return equator(
			Math.atan2(Math.sin(angle) * Math.cos(eps * d), Math.cos(angle)) / d,
			Math.asin(Math.sin(angle) * Math.sin(eps * d)) / d
		);
	});
	const planets = series(10, (i) => {
		const [ra, dec] = sw.calc_ut(t, i, 2050);
		return { ra, dec, lon: sw.calc_ut(t, i, 2 | flags)[0], ...equator(ra, dec) };
	});
	return {
		lat,
		lng,
		ramc,
		eps,
		offset,
		grid,
		belt,
		planets,
		stars: stars.map((v) => ({ ...v, ...equator(v.lon, v.lat) }))
	};
}
