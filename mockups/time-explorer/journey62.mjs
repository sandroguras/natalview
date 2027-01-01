const lightYear = 299792458 * 31557600;
export const landmarks62 = [
	[
		'Observable universe',
		92e9 * lightYear,
		'92 billion light-years',
		'Present diameter of the observable region. Space expanded while its oldest light travelled.'
	],
	[
		'Milky Way',
		1e5 * lightYear,
		'100,000 light-years',
		'Approximate width of the stellar disk. Our Sun lies in one of its spiral arms.'
	],
	[
		'Planetary orbits',
		60 * 149597870700,
		'60 AU',
		'Across Neptune’s orbit. The solar system extends much farther out.'
	],
	['Sun', 1.4e9, '1.4 million km', 'About 110 Earths could fit side by side across the Sun.'],
	['Earth', 12742000, '12,742 km', 'Mean diameter. Rotation makes the equator a little wider than the poles.'],
	['Human', 1.7, '1.7 m', 'Example standing height. This is a reference figure, independent of your chart.'],
	['Cell', 20e-6, '20 µm', 'An example animal cell. Fifty of these span a millimetre.'],
	['DNA', 2e-9, '2 nm', 'Width of the double helix, measured across the paired strands.'],
	['Atom', 1e-10, '100 pm', 'Representative width of an electron cloud. The cloud has no sharp edge.'],
	['Atomic nucleus', 5e-15, '5 fm', 'Example nuclear diameter. Almost all of an atom’s mass is concentrated here.']
];
export function journey62(value) {
	const zoom = Number.isFinite(value) ? Math.max(0, Math.min(landmarks62.length - 1, value)) : 0;
	const index = Math.floor(zoom),
		phase = zoom - index;
	const from = landmarks62[index][1],
		to = landmarks62[index + 1]?.[1] ?? from;
	const metres = from * (to / from) ** phase;
	return { zoom, index, phase, metres, earths: metres / landmarks62[4][1] };
}
