// Spherical Earth in light-ms. The timing constraint fixes one component of the source.
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const xyz = ({ lon, lat }) => {
	const a = (lon * Math.PI) / 180,
		b = (lat * Math.PI) / 180;
	return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
};
const h = { name: 'Hanford', lon: -119.408, lat: 46.455, color: '#efbc72' };
const l = { name: 'Livingston', lon: -90.774, lat: 30.563, color: '#55d7c5' };
const delta = xyz(l).map((x, i) => x - xyz(h)[i]);
const length = Math.hypot(...delta);
const [x, y, z] = delta.map((a) => a / length);
const r = Math.hypot(x, y);
const u = [-y / r, x / r, 0],
	v = [(-z * x) / r, (-z * y) / r, r];
const c = 6.9 / (21.25 * length),
	s = Math.sqrt(1 - c * c);
export function front57(angle, location) {
	const a = (angle * Math.PI) / 180;
	const source = [x, y, z].map((n, i) => c * n + s * (Math.cos(a) * u[i] + Math.sin(a) * v[i]));
	const sites = [h, l];
	if (location) sites.push({ ...location, name: 'Birthplace', color: '#bc9eff' });
	return {
		source,
		sites: sites.map((site) => {
			const point = xyz(site),
				mean = -21.25 * c * dot(point, [x, y, z]),
				spread = 21.25 * s * Math.hypot(dot(point, u), dot(point, v));
			return { ...site, delay: -21.25 * dot(point, source), min: mean - spread, max: mean + spread };
		})
	};
}
export function parse57(csv) {
	const rows = csv
		.trim()
		.split('\n')
		.map((line) => line.split(',').map(Number));
	const peak = rows.reduce((a, b) => (Math.abs(a[1]) > Math.abs(b[1]) ? a : b))[0];
	const lag = (6.9 * 16384) / 4000;
	return rows.map(([t, h, l], i) => {
		const k = i - lag,
			j = Math.floor(k);
		return { t: t - peak, h, l, aligned: j < 0 ? null : -(rows[j][2] * (1 - k + j) + rows[j + 1][2] * (k - j)) };
	});
}
export function traces57(rows, delay, aligned) {
	return rows
		.filter((q) => !aligned || q.aligned !== null)
		.map((q) => ({ t: q.t + delay, h: q.h, l: aligned ? q.aligned : q.l }));
}
