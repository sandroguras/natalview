const rad = Math.PI / 180;
export function catalogue69(rows) {
	const all = rows.map(([id, name, country, lat, lng]) => ({ id, name, country, lat, lng }));
	all.push({ id: 3413829, name: 'Reykjavík', country: 'IS', lat: 64.1355, lng: -21.8954 });
	const core =
		'Reykjavík|New York City|Lagos|Cairo|Delhi|Beijing|Moscow|Los Angeles|Nairobi|London|Paris|Rome|Lisbon|Berlin|Stockholm|Dubai|Cape Town|Singapore|Tokyo|Seoul|Bangkok|Sydney|Auckland|Honolulu|Vancouver|Chicago|Mexico City|Lima|Buenos Aires|São Paulo|Santiago|Istanbul'
			.split('|')
			.map((name) => all.find((c) => c.name === name))
			.filter(Boolean);
	return { all: all.sort((a, b) => a.name.localeCompare(b.name, 'en')), core };
}
// Rotate the chart zenith to the north pole. A city's spherical distance and
// bearing then specify its Hopf circle in stereographic coordinates.
export function fiber69(site, city) {
	const lat = site.lat * rad,
		b = city.lat * rad,
		dl = (city.lng - site.lng) * rad;
	const east = Math.sin(dl) * Math.cos(b);
	const north = Math.cos(lat) * Math.sin(b) - Math.sin(lat) * Math.cos(b) * Math.cos(dl);
	const up = Math.sin(lat) * Math.sin(b) + Math.cos(lat) * Math.cos(b) * Math.cos(dl);
	const theta = Math.atan2(Math.hypot(east, north), up);
	if (Math.PI - theta < 1e-8) return null;
	const bearing = theta < 1e-8 ? 0 : Math.atan2(east, north);
	const c = Math.cos(bearing),
		s = Math.sin(bearing),
		radius = 1 / Math.cos(theta / 2),
		offset = Math.tan(theta / 2);
	// Analytic centre and orthogonal radius vectors. Sample more densely near
	// the origin on large circles to avoid long chords through the viewport.
	const points = Array.from({ length: 97 }, (_, k) => {
		const u = k / 48 - 1;
		const t = Math.PI * (radius > 4 ? u * Math.abs(u) : u);
		const x = Math.sin(t),
			y = offset - radius * Math.cos(t);
		return [x * c + y * s, y * c - x * s, x * offset];
	});
	return { theta, radius, points };
}
export function light69(alt) {
	if (Math.abs(alt) <= 1.5) return 'Sun on edge';
	if (alt > 0) return 'Day';
	return alt >= -18 ? 'Twilight' : 'Night';
}
export function sphere69(az, alt) {
	const horizontal = Math.cos(alt * rad);
	return [horizontal * Math.sin(az * rad), horizontal * Math.cos(az * rad), Math.sin(alt * rad)];
}
export function places69(site, core, extra) {
	const rings = [{ ...site, name: 'Home', id: 0, ...fiber69(site, site) }];
	for (const city of [...core, ...(extra ? [extra] : [])]) {
		if (rings.some((r) => r.id === city.id)) continue;
		const f = fiber69(site, city);
		if (f && f.theta > 1e-8) rings.push({ ...city, ...f });
	}
	return rings;
}
export function sky69(sw, t, locations, dark) {
	const colors = dark ? ['#f4c274', '#f46b82', '#bf9aef', '#819cf7'] : ['#a66514', '#b82247', '#79439d', '#375aab'];
	const positions = Array.from({ length: 10 }, (_, i) => sw.calc_ut(t, i, 2));
	const sky = locations.map((loc) => {
		const geo = [loc.lng, loc.lat, 0];
		const planets = positions.map((p, i) => {
			const a = sw.azalt(t, 0, geo, 0, 15, p),
				alt = a.trueAltitude,
				az = (a.azimuth + 180) % 360;
			return { i, az, alt, point: sphere69(az, alt) };
		});
		const state = light69(planets[0].alt);
		const color = colors[['Day', 'Sun on edge', 'Twilight', 'Night'].indexOf(state)];
		return { ...loc, planets, state, color };
	});
	return sky;
}
