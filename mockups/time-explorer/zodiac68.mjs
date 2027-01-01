const rad = Math.PI / 180;
const labels = ['Fire', 'Earth', 'Air', 'Water', 'Cardinal', 'Fixed', 'Mutable'];
const colors = ['#ff976b', '#acc586', '#77cfe5', '#969bff', '#ff7588', '#ffca74', '#c497ff'];
const paper = ['#b4411e', '#517321', '#146b81', '#5046ab', '#b22a52', '#995305', '#823faa'];
const loop = (count, fn) => Array.from({ length: count + 1 }, (_, i) => fn(i / count));
// Shift the torus parameter by half a sign. At each sign centre the
// major circle advances 90° and the minor circle advances 120°.
export function torus68(a, b) {
	const r = 1 + 0.48 * Math.cos(b * rad);
	return [r * Math.cos(a * rad), r * Math.sin(a * rad), 0.48 * Math.sin(b * rad)];
}
export function knotPoint68(lon) {
	return torus68((lon - 15) * 3, (lon - 15) * 4);
}
export function zodiac68(lons, dark) {
	const palette = dark ? colors : paper;
	const bands = Array.from({ length: 12 }, (_, i) => ({
		color: palette[i % 4],
		element: i % 4,
		quality: 4 + (i % 3),
		points: loop(48, (t) => knotPoint68((i + t) * 30))
	}));
	const planets = lons.map((lon) => {
		const sign = Math.floor((((lon % 360) + 360) % 360) / 30);
		return { sign, point: knotPoint68(lon), element: bands[sign].element, quality: bands[sign].quality };
	});
	const hoops = labels.map((name, i) => {
		const key = i < 4 ? 'element' : 'quality';
		return {
			name,
			color: palette[i],
			members: planets.flatMap((p, k) => (p[key] === i ? [k] : [])),
			signs: bands.flatMap((b, k) => (b[key] === i ? [k] : [])),
			points: loop(96, (t) => (i < 4 ? torus68(90 * i, 360 * t) : torus68(360 * t, (i - 4) * 120)))
		};
	});
	return { bands, planets, hoops };
}
