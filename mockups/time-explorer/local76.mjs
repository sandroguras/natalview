export function horizontal76(sw, t, geo, lon, lat = 0) {
	const a = sw.azalt(t, 0, geo, 0, 15, [lon, lat, 1]);
	return { az: (a.azimuth + 180) % 360, alt: a.trueAltitude };
}

export function sky76(sw, t, birth, geo, catalog) {
	const project = (lon, lat) => horizontal76(sw, t, geo, lon, lat);
	const angles = sw.houses_ex(birth, 2, geo[1], geo[0], 'E').ascmc;
	const marks = Array.from({ length: 22 }, (_, i) => {
		const natal = i >= 10,
			id = i % 10;
		const [lon, lat] =
			i >= 20 ? [angles[i - 20], 0] : natal ? [sw.calc_ut(birth, id, 2)[0], 0] : sw.calc_ut(t, id, 2);
		return { id, natal, lon, lat, ...project(lon, lat) };
	});
	const belt = Array.from({ length: 361 }, (_, i) => project(i));
	const stars = catalog.map(({ lon, lat, mag }) => ({ ...project(lon, lat), mag }));
	return { marks, belt, stars };
}

export function events76(sw, t, geo, m, crossing) {
	const altitude = (at) => {
		const [lon, lat] = m.natal ? [m.lon, 0] : sw.calc_ut(at, m.id, 2);
		return horizontal76(sw, at, geo, lon, lat).alt;
	};
	const first = crossing(t, altitude);
	if (!first) return [];
	const second = crossing(first.at, altitude);
	return second && first.rise !== second.rise ? [first, second] : [first];
}

export function bearing76(az) {
	return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((az % 360) + 360) % 360) / 45) % 8];
}
