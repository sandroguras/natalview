// Grid sketches of the planetary characters in Agrippa II.22.
// The printed strokes are idealised and aligned to the centres of the outer cells.
const curve = (fn) => Array.from({ length: 33 }, (_, k) => fn(k / 32));
const circle = (x, y, r) => curve((t) => [x + r * Math.cos(2 * Math.PI * t), y + r * Math.sin(2 * Math.PI * t)]);
const bow = (x, y, X, Y, d) =>
	curve((t) => [x + t * (X - x) - d * 4 * t * (1 - t) * (Y - y), y + t * (Y - y) + d * 4 * t * (1 - t) * (X - x)]);
function turns(paths, m) {
	return [0, 1, 2, 3].flatMap((k) =>
		paths.map((line) =>
			line.map(
				([x, y]) =>
					[
						[x, y],
						[m - y, x],
						[m - x, m - y],
						[y, m - x]
					][k]
			)
		)
	);
}
export function sealPaths65(n) {
	const m = n - 1;
	const cross = [
		[
			[0, 0],
			[m, m]
		],
		[
			[0, m],
			[m, 0]
		]
	];
	switch (n) {
		case 3:
			return [
				cross[0],
				[
					[1, 0],
					[0.5, 1.5],
					[1.5, 0.5],
					[1, 2]
				],
				[
					[0, 1],
					[1.5, 0.5]
				],
				[
					[0.5, 1.5],
					[2, 1]
				]
			];
		case 4:
			return [...cross, circle(1.5, 1.5, 1.5)];
		case 5:
			return [
				...cross,
				...turns([curve((t) => [2 - Math.cos(t * Math.PI), Math.sin(t * Math.PI)])], 4).filter(
					(_, i) => i !== 1
				),
				bow(3.5, 0.9, 4, 4, -0.04)
			];
		case 6:
			return [
				...cross,
				...turns(
					[
						bow(1, 0, 4, 0, 0.35),
						[
							[0.25, 1.75],
							[1, 0],
							[2.4, 0.6]
						],
						[
							[2.6, 0.6],
							[4, 0],
							[4.75, 1.75]
						]
					],
					5
				)
			];
		case 7:
			return [
				...cross,
				[
					[3, 0],
					[3, 2]
				],
				[
					[2, 0],
					[3, 1],
					[4, 0]
				],
				[
					[1.85, 1],
					[4.15, 1]
				],
				circle(3, 5, 1),
				bow(5.5, 1, 6, 6, -0.025),
				bow(0, 2, 0, 4, -0.5)
			];
		case 8:
			return [
				...cross,
				...turns(
					[
						[
							[0, 3],
							[3, 0]
						],
						[
							[0, 0.6],
							[0, 2.2]
						],
						[
							[0.6, 0],
							[2.2, 0]
						],
						circle(3.5, 1.55, 0.74)
					],
					7
				)
			];
		case 9:
			return [...cross, ...turns([bow(1, 0, 7, 0, 0.42), bow(1, 0, 7, 0, 0.28), bow(1, 0, 7, 0, 0.34)], 8)];
		default:
			throw new RangeError('Square order must be 3–9');
	}
}
export function trace65(values, numeric = false) {
	const n = Math.sqrt(values.length);
	const paths = numeric
		? [
				values.map((_, i) => {
					const k = values.indexOf(i + 1);
					return [k % n, Math.floor(k / n)];
				})
			]
		: sealPaths65(n);
	const touched = new Set();
	// Sample equally along every segment so even long diagonals follow raised tiles.
	const lines = paths.map((line) =>
		line.flatMap(([x, y], i) => {
			const [a, b] = line[Math.max(0, i - 1)];
			const steps = Math.max(1, Math.ceil(6 * Math.hypot(x - a, y - b)));
			return Array.from({ length: steps }, (_, j) => {
				const t = (j + 1) / steps,
					u = a + (x - a) * t,
					v = b + (y - b) * t;
				const col = Math.round(u),
					row = Math.round(v);
				if (Math.max(Math.abs(u - col), Math.abs(v - row)) < 0.39) touched.add(row * n + col);
				return [u, v];
			});
		})
	);
	return { paths: lines, touched };
}
export function inspect65(values, k) {
	const n = Math.sqrt(values.length),
		r = Math.floor(k / n),
		c = k % n;
	const row = values.slice(r * n, (r + 1) * n),
		column = values.filter((_, i) => i % n === c);
	const sum = (a) => a.reduce((s, v) => s + v, 0);
	const diagonals = [];
	if (r === c) diagonals.push(sum(values.filter((_, i) => i % (n + 1) === 0)));
	if (r + c === n - 1) diagonals.push(sum(values.filter((_, i) => Math.floor(i / n) + (i % n) === n - 1)));
	return { r, c, row, column, rowSum: sum(row), colSum: sum(column), diagonals };
}
