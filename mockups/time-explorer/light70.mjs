const rad70 = Math.PI / 180;
const wrap70 = (x) => ((x % 360) + 360) % 360;

// Intersect the small circle around the antisolar direction with the local
// horizon. Azimuth runs clockwise from north, unlike Swiss azimuth.
export function arc70(sunAz, sunAlt) {
	const az = wrap70(sunAz + 180),
		alt = -sunAlt;
	const marks = [{ name: 'Opposite Sun', az, alt }];
	const peak = alt + 42;
	marks.push({ name: 'Crown', az: peak > 90 ? wrap70(az + 180) : az, alt: peak > 90 ? 180 - peak : peak });
	if (Math.abs(alt) < 42) {
		const d = Math.acos(Math.min(1, Math.cos(42 * rad70) / Math.cos(alt * rad70))) / rad70;
		marks.push(
			{ name: 'Left foot', az: wrap70(az - d), alt: 0 },
			{ name: 'Right foot', az: wrap70(az + d), alt: 0 }
		);
	}
	const state =
		sunAlt <= 0 ? 'Sun below horizon' : sunAlt >= 42 ? 'Primary bow below horizon' : 'Primary bow above horizon';
	return { az, alt, state, marks };
}

export function light70(sw, t, geo, signs) {
	const sun = sw.azalt(t, 0, geo, 0, 15, sw.calc_ut(t, 0, 2));
	const arc = arc70(sun.azimuth + 180, sun.trueAltitude);
	const cells = [['Direction', 'Azimuth °', 'Altitude °', 'Tropical longitude °', 'Sign']];
	for (const m of arc.marks) {
		// Flag zero converts horizon to ecliptic. The wrapper calls this field ra
		// for both coordinate systems. Only longitude is needed here.
		const lon = wrap70(sw.azalt_rev(t, 0, geo, [wrap70(m.az + 180), m.alt, 1]).ra);
		m.lon = lon;
		m.sign = signs[Math.floor(lon / 30)];
		m.label = Math.floor(lon % 30) + '° ' + m.sign;
		cells.push([m.name, ...[m.az, m.alt, lon].map((x) => x.toFixed(4)), m.sign]);
	}
	return { ...arc, cells };
}
