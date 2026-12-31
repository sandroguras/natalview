// Offline geometry from the compact B1875 table in the locked Astronomy Engine release.
// Compact longitude and latitude units are 1/24 degree. Each row extends north
// until an earlier row takes precedence. Extract numbers only, never execute source.
export function boundaries50(source) {
	const names = [
		...source
			.split('const ConstelNames = [')[1]
			.split('];')[0]
			.matchAll(/\['(\w+)', '([^']+)'\]/g)
	].map((m) => m[1]);
	const rows = [
		...source
			.split('const ConstelBounds = [')[1]
			.split('];')[0]
			.matchAll(/\[([0-9., -]+)\]/g)
	].map((m) => m[1].split(',').map(Number));
	if (
		names.length !== 88 ||
		rows.length !== 357 ||
		rows.some((r) => r.length !== 4 || r.some((x) => !Number.isFinite(x)))
	)
		throw Error('Check Astronomy Engine constellation table format');
	const unique = (xs) => [...new Set(xs)].sort((a, b) => a - b);
	const xs = unique(rows.flatMap((r) => [r[1], r[2]])),
		ys = unique([...rows.map((r) => r[3]), 2160]);
	const grid = ys
		.slice(0, -1)
		.map((y) =>
			xs.slice(0, -1).map((x) => names[rows.find(([, lo, hi, min]) => x >= lo && x < hi && y >= min)[0]])
		);
	const edges = [];
	function scan(values, left, right, point) {
		let previous = '';
		for (let k = 0; k < values.length - 1; k++) {
			const a = left(k),
				b = right(k),
				key = a + b;
			if (a !== b) {
				if (previous === key) edges.at(-1).splice(4, 2, ...point(values[k + 1]));
				else edges.push([a, b, ...point(values[k]), ...point(values[k + 1])]);
			}
			previous = key;
		}
	}
	xs.slice(0, -1).forEach((x, i) =>
		scan(
			ys,
			(k) => grid[k].at(i - 1),
			(k) => grid[k][i],
			(y) => [x / 24, y / 24]
		)
	);
	ys.slice(1, -1).forEach((y, j) =>
		scan(
			xs,
			(k) => grid[j][k],
			(k) => grid[j + 1][k],
			(x) => [x / 24, y / 24]
		)
	);
	return edges;
}
