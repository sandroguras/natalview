// In order from Mercury outwards. Each regular solid touches the inner
// sphere with its faces and the outer sphere with its vertices.
export const planets63 = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn'];
export const solids63 = ['Octahedron', 'Icosahedron', 'Dodecahedron', 'Tetrahedron', 'Cube'];
export const bodies63 = [2, 3, 14, 4, 5, 6];
const dualRatio = Math.sqrt(15 - 6 * Math.sqrt(5));
export const factors63 = [Math.sqrt(3), dualRatio, dualRatio, 3, Math.sqrt(3)];

export function radii63(anchor = 2, distance = 1) {
	if (
		!Number.isInteger(anchor) ||
		anchor < 0 ||
		anchor >= planets63.length ||
		!Number.isFinite(distance) ||
		distance <= 0
	)
		throw new RangeError('Invalid orbital reference');
	const radii = [1];
	for (const factor of factors63) radii.push(radii.at(-1) * factor);
	return radii.map((r) => (r / radii[anchor]) * distance);
}

export function compare63(sw, jd, anchor = -1) {
	const positions = bodies63.map((id) => sw.calc_ut(jd, id, 2 | 8 | 16));
	const actual = positions.map((p) => p[2]),
		angles = positions.map((p) => p[0]);
	if (!actual.every((d) => Number.isFinite(d) && d > 0) || !angles.every(Number.isFinite))
		throw new RangeError('Invalid heliocentric position');
	const radii = anchor === -1 ? radii63() : radii63(anchor, actual[anchor]);
	const delta = radii.map((r, i) => 100 * (r / actual[i] - 1));
	const cells = [
		['Planet', 'Model AU', 'Chart AU', 'Difference %', 'Heliocentric longitude °', 'Reference'],
		...planets63.map((name, i) => [
			name,
			radii[i].toFixed(6),
			actual[i].toFixed(6),
			delta[i].toFixed(3),
			angles[i].toFixed(5),
			planets63[anchor] ?? 'Earth at 1 AU'
		])
	];
	return { radii, angles, actual, delta, cells };
}
