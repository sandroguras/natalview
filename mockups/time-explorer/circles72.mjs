const rad72 = Math.PI / 180;
const dot72 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const direction72 = (lon, lat) => [
	Math.cos(lon * rad72) * Math.cos(lat * rad72),
	Math.sin(lon * rad72) * Math.cos(lat * rad72),
	Math.sin(lat * rad72)
];
export function planes72(A, jd, lat, lng) {
	const t = jd - 2451545;
	const ect = A.Rotation_EQJ_ECT(t);
	// Astronomy Engine stores each source basis vector as a row.
	const hor = A.Rotation_EQJ_HOR(t, new A.Observer(lat, lng, 0)).rot;
	const toEcliptic = (matrix) => A.CombineRotation(matrix, ect).rot;
	const local = toEcliptic({ rot: hor.map((_, i) => hor.map((row) => row[i])) });
	const equator = toEcliptic(A.Rotation_EQD_EQJ(t));
	const galaxy = toEcliptic(A.Rotation_GAL_EQJ());
	return [
		{ name: 'Horizon', u: local[0], v: local[1].map((x) => -x), radius: 0.42 },
		{ name: 'Equator', u: equator[0], v: equator[1], radius: 0.6 },
		{ name: 'Ecliptic', u: [1, 0, 0], v: [0, 1, 0], radius: 0.79 },
		{ name: 'Milky Way', u: galaxy[0], v: galaxy[1], radius: 1 }
	];
}
export function project72(ring, lon, lat) {
	const point = direction72(lon, lat);
	const x = dot72(point, ring.u),
		y = dot72(point, ring.v);
	return { angle: (Math.atan2(y, x) / rad72 + 360) % 360, offset: Math.acos(Math.min(1, Math.hypot(x, y))) / rad72 };
}
export function place72(rings, stars, planets, orb) {
	const marks = planets.map((body, i) => ({
		...body,
		...project72(rings[2], body.lon, body.lat),
		planet: true,
		id: 'planet' + i,
		ring: 2
	}));
	for (const star of stars) {
		let nearest = null;
		for (const [ring, basis] of rings.entries()) {
			const q = project72(basis, star.lon, star.lat);
			if (!nearest || q.offset < nearest.offset) nearest = { ring, ...q };
		}
		if (nearest.offset <= orb + 1e-9) marks.push({ ...star, ...nearest, planet: false });
	}
	return marks;
}
export function eligible72(q) {
	return q.mag < 5 && /^[a-z]{2}(?:-\d+)?[A-Z][a-zA-Z]{2}$/.test(q.id);
}
export function display72(rings, marks, mask, id) {
	const visible = marks.map((m, i) => ({ m, i })).filter(({ m }) => !(mask & (1 << m.ring)));
	const selected = (visible.find(({ m }) => m.id === id) ?? visible[0])?.i ?? -1;
	const cells = [
		['Object', 'ID', 'Circle', 'Angle °', 'Distance °', 'Tropical longitude °', 'Latitude °', 'Magnitude']
	];
	for (const { m } of visible)
		cells.push([
			m.name,
			m.id,
			rings[m.ring].name,
			...[m.angle, m.offset, m.lon, m.lat].map((x) => x.toFixed(4)),
			m.planet ? '' : String(m.mag)
		]);
	return { visible, selected, cells };
}
