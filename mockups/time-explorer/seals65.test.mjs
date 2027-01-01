import { test } from 'node:test';
import assert from 'node:assert/strict';
import { square64 } from './threads64.mjs';
import { sealPaths65, trace65, inspect65 } from './seals65.mjs';
test('each seal fits its square with distinct paths and no jumps inside strokes', () => {
	const seen = new Set();
	for (let n = 3; n <= 9; n++) {
		const { paths, touched } = trace65(square64(n));
		seen.add(JSON.stringify(paths));
		assert.ok(touched.size > 0 && touched.size <= n * n);
		for (const line of paths)
			line.forEach(([x, y], i) => {
				assert.ok(x >= -1e-10 && x <= n - 1 + 1e-10 && y >= -1e-10 && y <= n - 1 + 1e-10);
				if (i) assert.ok(Math.hypot(x - line[i - 1][0], y - line[i - 1][1]) < 0.17);
			});
	}
	assert.equal(seen.size, 7);
	assert.throws(() => sealPaths65(10), RangeError);
});
test('number paths visit every value in increasing order', () => {
	for (let n = 3; n <= 9; n++) {
		const values = square64(n),
			{ paths, touched } = trace65(values, true);
		assert.equal(touched.size, n * n);
		let last = -1;
		for (let i = 1; i <= n * n; i++) {
			const k = values.indexOf(i);
			last = paths[0].findIndex(([x, y], j) => j > last && x === k % n && y === Math.floor(k / n));
			assert.notEqual(last, -1);
		}
	}
});
test('inspect row, column and both diagonals for every cell', () => {
	for (let n = 3; n <= 9; n++) {
		const values = square64(n),
			sum = (n * (n * n + 1)) / 2;
		values.forEach((v, i) => {
			const a = inspect65(values, i);
			assert.equal(a.row[a.c], v);
			assert.equal(a.column[a.r], v);
			assert.equal(a.rowSum, sum);
			assert.equal(a.colSum, sum);
			assert.ok(a.diagonals.every((d) => d === sum));
		});
	}
	assert.deepEqual(inspect65(square64(5), 12).diagonals, [65, 65]);
});
