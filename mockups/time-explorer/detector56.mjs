// Educational approximation of the original 86-string array. Grid locations and
// indices are schematic and are not surveyed IceCube hardware identifiers.
export function array56() {
	const grid = [];
	for (let i = -6; i <= 6; i++)
		for (let j = -6; j <= 6; j++) {
			const x = 125 * (i + j / 2),
				y = (125 * Math.sqrt(3) * j) / 2;
			grid.push({ x, y, r: i * i + i * j + j * j });
		}
	const standard = Array.from({ length: 60 }, (_, i) => 1450 + (i * 1000) / 59);
	const inner = Array.from({ length: 60 }, (_, i) => (i < 10 ? 1760 + i * 10 : 2100 + (i - 10) * 7));
	const strings = grid
		.sort((a, b) => a.r - b.r)
		.slice(0, 78)
		.map(({ x, y }) => ({ x, y, depths: standard }));
	for (let i = 0; i < 8; i++) {
		const angle = (Math.PI * i) / 4;
		strings.push({ x: 70 * Math.cos(angle), y: 70 * Math.sin(angle), depths: inner });
	}
	return strings;
}

// J2000 direction at event time in a local frame at the geographic South Pole.
// Astronomy Engine returns north, west, up. Longitude zero sets the reference meridian.
export function incoming56(A, { jd, ra, dec }) {
	const matrix = A.Rotation_EQJ_HOR(jd - 2451545, new A.Observer(-90, 0, 0)).rot;
	const rad = Math.PI / 180,
		h = Math.cos(dec * rad);
	const dir = [h * Math.cos(ra * rad), h * Math.sin(ra * rad), Math.sin(dec * rad)];
	const [north, west, up] = [0, 1, 2].map((i) => dir.reduce((v, x, j) => v + x * matrix[j][i], 0));
	return [-west, north, up];
}
export const duration56 = 1480 / 299.792458;
export function hits56(strings, source, radius) {
	const hits = [];
	const n = 1.32,
		k = Math.sqrt(n * n - 1);
	// The muon travels at c from +740 to -740 m along the source vector.
	// Earliest direct arrival minimizes (emission distance + n * photon distance).
	for (const [i, { x, y, depths }] of strings.entries()) {
		for (const [j, depth] of depths.entries()) {
			const z = 1950 - depth;
			const along = -(x * source[0] + y * source[1] + z * source[2]);
			const rho = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along));
			if (rho > radius) continue;
			const emission = along - rho / k;
			const t = (740 + along + rho * k) / 1480;
			if (emission < -740 || t > 1) continue;
			hits.push({ x, y, depth, t, us: t * duration56, string: i + 1, sensor: j + 1, rho });
		}
	}
	return hits.sort((a, b) => a.t - b.t || a.string - b.string || a.sensor - b.sensor);
}
