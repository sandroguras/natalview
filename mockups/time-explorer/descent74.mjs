// In ecliptic coordinates the Galactic pole is normal to the Milky Way.
// A quarter turn from its projected longitude gives the two nodes.
export function nodes74(A, jd) {
	const matrix = A.CombineRotation(A.Rotation_GAL_EQJ(), A.Rotation_EQJ_ECT(jd - 2451545));
	const [x, y] = matrix.rot[2];
	const first = ((Math.atan2(y, x) * 180) / Math.PI + 450) % 180;
	return [first, first + 180];
}

export const path74 = [6, 5, 4, 0, 3, 2, 1];
const faculties = ['Reason', 'Action', 'Spirit', 'Perception', 'Desire', 'Speech', 'Growth'];
export function descent74(sw, A, jd, names, glyphs, colors, measured) {
	const nodes = nodes74(A, jd);
	const gate = (i) => ({
		name: measured ? 'Galactic crossing ' + (i + 1) : i ? 'Gate of Capricorn' : 'Gate of Cancer',
		lon: measured ? nodes[i] : 90 + 180 * i,
		label: i ? 'Return' : 'Entry',
		glyph: measured ? '✧' : i ? '♑︎' : '♋︎',
		color: '#ebc587',
		node: nodes[i]
	});
	const levels = [
		gate(0),
		...path74.map((body, i) => ({
			name: names[body],
			body,
			glyph: glyphs[body],
			label: faculties[i],
			color: colors[body],
			lon: sw.calc_ut(jd, body, 2)[0]
		})),
		{ name: 'Earth', label: 'Embodiment', glyph: '⊕', color: '#69b4db', lon: 0 },
		gate(1)
	];
	const cells = [['Stage', 'Object', 'Symbolism', 'Tropical longitude °', 'Galactic crossing °']];
	levels.forEach((q, i) =>
		cells.push([String(i + 1), q.name, q.label, i === 8 ? '' : q.lon.toFixed(5), q.node?.toFixed(5) ?? ''])
	);
	return { levels, cells };
}
export function step74(progress, elapsed, rate, reduced) {
	if (reduced) return Math.min(9, Math.floor(progress) + 1);
	return Math.min(9, progress + (Math.max(0, Math.min(100, elapsed)) * rate) / 2100);
}
