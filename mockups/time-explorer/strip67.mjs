// An unordered pair is a chord. Double its midpoint angle to identify
// antipodal midpoints, reversing the width coordinate at the seam.
export function chord67(left, right) {
	const mod = (x) => ((x % 360) + 360) % 360;
	const arc = mod(right - left + 180) - 180;
	const mid = mod(left + arc / 2);
	const separation = Math.abs(arc);
	const v = (1 - separation / 180) * (mid < 180 ? 1 : -1);
	return { u: mod(2 * mid), v: v || 0, separation };
}
const aspects67 = [
	[0, 'Conjunction'],
	[60, 'Sextile'],
	[90, 'Square'],
	[120, 'Trine'],
	[180, 'Opposition']
];
export function strip67(lons, orb = 5) {
	const planets = lons.map((l) => chord67(l, l));
	const points = lons.flatMap((x, a) =>
		lons.slice(a + 1).map((y, j) => {
			const pos = chord67(x, y);
			const dist = (q) => Math.abs(pos.separation - q[0]);
			const nearest = aspects67.reduce((best, q) => (dist(q) < dist(best) ? q : best));
			const gap = dist(nearest);
			return { ...pos, a, b: a + j + 1, angle: nearest[0], aspect: nearest[1], gap, active: gap <= orb };
		})
	);
	const ranking = points.map((_, i) => i).sort((i, j) => points[i].gap - points[j].gap);
	return { points, planets, ranking, count: points.filter((p) => p.active).length };
}
export function tracks67(model, ids) {
	return aspects67.map(([angle, label]) => {
		const pairs = ids.filter((i) => model.points[i].angle === angle);
		return { angle, label, closest: pairs[0], count: pairs.filter((i) => model.points[i].active).length };
	});
}
