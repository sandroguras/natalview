// Project the ecliptic using two perpendicular Swiss horizontal vectors.
// The physical horizon stays fixed when changing zodiac coordinates.
const rad33 = Math.PI / 180;
function vector33({ azimuth, trueAltitude }) {
	const az = (azimuth + 180) * rad33,
		alt = trueAltitude * rad33;
	return [Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt), Math.sin(alt)];
}
export function east33(sw, t, lat, lng, flags) {
	if (![t, lat, lng].every(Number.isFinite) || Math.abs(lat) >= 90 || Math.abs(lng) > 180) return null;
	const geo = [lng, lat, 0];
	const project = (lon) => vector33(sw.azalt(t, 0, geo, 0, 15, [lon, 0, 1]));
	const a = project(0),
		b = project(90);
	// Solve z=0; choose the eastern of the two antipodal intersections.
	if (Math.hypot(a[2], b[2]) < 1e-8) return null;
	let tropical = Math.atan2(-a[2], b[2]) / rad33;
	if (a[0] * Math.cos(tropical * rad33) + b[0] * Math.sin(tropical * rad33) < 0) tropical += 180;
	const ascendant = (mask) => sw.houses_ex(t, 2 | mask, lat, lng, 'E').ascmc[0];
	const offset = flags ? ascendant(0) - ascendant(flags) : 0;
	const longitude = (((tropical - offset) % 360) + 360) % 360;
	const point = (lon) => {
		const angle = (lon + offset) * rad33;
		const [x, y, z] = a.map((v, i) => v * Math.cos(angle) + b[i] * Math.sin(angle));
		return { az: (Math.atan2(x, y) / rad33 + 360) % 360, alt: Math.atan2(z, Math.hypot(x, y)) / rad33 };
	};
	return { longitude, asc: point(longitude), belt: Array.from({ length: 360 }, (_, i) => point(i)) };
}
