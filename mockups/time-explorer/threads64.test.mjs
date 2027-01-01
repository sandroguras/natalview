// threads64.test.mjs: written without being run; run with `node --test threads64.test.mjs`.
import assert from 'node:assert/strict';
import test from 'node:test';
import { layout64, square64, threads64 } from './threads64.mjs';

const SIZES = [
	[220, 220],
	[220, 320],
	[320, 320],
	[390, 480],
	[640, 600],
	[950, 700],
	[950, 950]
];
const SAMPLE = {
	dark: true,
	selected: -1,
	hover: -1,
	asc: 123.4,
	longitudes: [341.2, 95.8, 12.1, 280.4, 281.9, 279.7, 187.5],
	marks: ['', 'Hour', '', 'Day', '', '', 'Ruler']
};

function fakeCanvas(w, h) {
	const log = { depth: 0, text: [], styles: [], calls: 0 };
	const check = (name, args) => {
		for (const value of args) {
			if (typeof value === 'number') assert.ok(Number.isFinite(value), `${name} received ${value}`);
		}
	};
	const state = { globalAlpha: 1 };
	const context = new Proxy(state, {
		get(target, name) {
			if (name in target) return target[name];
			return (...args) => {
				log.calls++;
				check(String(name), args);
				if (name === 'save') log.depth++;
				if (name === 'restore') assert.ok(--log.depth >= 0, 'restore without save');
				if (name === 'arc') assert.ok(args[2] >= 0, 'negative arc radius');
				if (name === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0, 'negative ellipse radius');
				if (name === 'fillText') log.text.push(args[0]);
				if (String(name).endsWith('Gradient')) {
					return {
						addColorStop(offset, color) {
							assert.ok(offset >= 0 && offset <= 1);
							assert.doesNotMatch(color, /NaN|undefined/);
						}
					};
				}
				return undefined;
			};
		},
		set(target, name, value) {
			check(String(name), [value]);
			if (typeof value === 'string') {
				assert.doesNotMatch(value, /NaN|undefined/);
				log.styles.push(value);
			}
			target[name] = value;
			return true;
		}
	});
	return { clientWidth: w, clientHeight: h, width: 0, height: 0, getContext: () => context, log };
}

for (const [w, h] of SIZES) {
	test(`every cell, header and wheel point is hit at ${w}x${h}`, () => {
		const hit = threads64(fakeCanvas(w, h), SAMPLE);
		const L = layout64(w, h);
		for (let row = 0; row < 7; row++) {
			for (let col = 0; col < 7; col++) {
				const { x, y, r } = L.cell(row, col);
				for (const [dx, dy] of [
					[0, 0],
					[r, 0],
					[-r, 0],
					[0, r],
					[0, -r]
				]) {
					assert.equal(hit(x + dx, y + dy), row * 7 + col);
				}
			}
		}
		for (let col = 0; col < 7; col++) {
			const { x, y } = L.head(col);
			assert.equal(hit(x, y), 49 + col);
		}
		L.points(SAMPLE.longitudes, SAMPLE.asc).forEach(({ x, y }, col) => assert.equal(hit(x, y), 49 + col));
	});

	test(`empty areas return -1 at ${w}x${h}`, () => {
		const hit = threads64(fakeCanvas(w, h), SAMPLE);
		const L = layout64(w, h);
		const empty = [
			[1, 1],
			[w * 0.05, L.bottom - 1],
			[w * 0.95, L.bottom - 1],
			[w / 2, h * 0.69],
			[-10, h / 2],
			[w + 10, h / 2],
			[w / 2, h + 40],
			[NaN, 10]
		];
		for (const [x, y] of empty) assert.equal(hit(x, y), -1, `${x}, ${y}`);
	});

	test(`the layout stays inside ${w}x${h}`, () => {
		const L = layout64(w, h);
		assert.ok(Math.abs(L.rows[7] - L.bottom) < 1e-6);
		assert.ok(L.xAt(7, L.top) - L.xAt(0, L.top) > L.xAt(7, L.bottom) - L.xAt(0, L.bottom));
		assert.ok(L.head(0).x - L.planet > 0 && L.head(0).y - L.planet > 0);
		assert.ok(L.cx - L.rx > 0 && L.cy + L.ry * 1.08 < h);
		assert.ok(L.cy - L.ry > L.bottom);
	});
}

test('neighbouring cells meet without a gap', () => {
	const hit = threads64(fakeCanvas(500, 500), SAMPLE);
	const L = layout64(500, 500);
	for (let row = 1; row < 7; row++) {
		assert.equal(hit(250, L.rows[row] - 0.01), (row - 1) * 7 + 3);
		assert.equal(hit(250, L.rows[row] + 0.01), row * 7 + 3);
	}
	assert.equal(hit(250, L.top - 0.01), 52);
	assert.equal(hit(250, L.top + 0.01), 3);
});

test('identical longitudes remain separately selectable', () => {
	for (const [w, h] of SIZES) {
		const longitudes = Array(7).fill(359.9);
		const hit = threads64(fakeCanvas(w, h), { ...SAMPLE, longitudes });
		layout64(w, h)
			.points(longitudes, SAMPLE.asc)
			.forEach(({ x, y }, col) => assert.equal(hit(x, y), 49 + col));
	}
});

test('the wheel puts the ascendant left and increasing longitude below it', () => {
	const L = layout64(600, 600);
	const [sun] = L.points([100], 100);
	assert.ok(sun.x < L.cx && Math.abs(sun.y - L.cy) < 1e-6);
	const [later] = L.points([190], 100);
	assert.ok(Math.abs(later.x - L.cx) < 1e-6 && later.y > L.cy);
	const [wrapped] = L.points([10], 350);
	const [same] = L.points([20], 0);
	assert.ok(Math.hypot(wrapped.x - same.x, wrapped.y - same.y) < 1e-6);
});

test('spreading keeps leaders at the true degree', () => {
	const L = layout64(600, 600);
	const points = L.points([50, 50, 51], 0);
	assert.deepEqual(points[0].rim, L.onWheel(50, 0.76));
	assert.deepEqual(points[1].rim, points[0].rim);
	assert.deepEqual(points[2].rim, L.onWheel(51, 0.76));
});

test('planetary squares contain each number once and are magic', () => {
	for (let n = 3; n <= 9; n++) {
		const cells = square64(n);
		const total = (n * (n * n + 1)) / 2;
		const sum = (pick) => Array.from({ length: n }, (_, i) => cells[pick(i)]).reduce((a, b) => a + b, 0);
		assert.deepEqual(
			[...cells].sort((a, b) => a - b),
			Array.from({ length: n * n }, (_, i) => i + 1)
		);
		for (let i = 0; i < n; i++) {
			assert.equal(
				sum((k) => i * n + k),
				total
			);
			assert.equal(
				sum((k) => k * n + i),
				total
			);
		}
		assert.equal(
			sum((k) => k * n + k),
			total
		);
		assert.equal(
			sum((k) => k * n + n - 1 - k),
			total
		);
	}
	assert.deepEqual(square64(3), [4, 9, 2, 3, 5, 7, 8, 1, 6]);
	assert.deepEqual(square64(9).slice(0, 9), [37, 78, 29, 70, 21, 62, 13, 54, 5]);
});

test('both themes draw every selection with finite values and balanced state', () => {
	for (const dark of [true, false]) {
		for (let id = -1; id < 56; id++) {
			const canvas = fakeCanvas(220, 320);
			threads64(canvas, { ...SAMPLE, dark, selected: id, hover: 55 - id });
			assert.equal(canvas.log.depth, 0);
			assert.ok(canvas.log.calls > 1000);
		}
	}
});

test('symbols and supplied marks are drawn', () => {
	const canvas = fakeCanvas(600, 600);
	threads64(canvas, SAMPLE);
	const expected = ['Sa', 'Mo', 'Pb', 'Hg', 'XXI', 'II', 'Hour', 'Day', 'Ruler', 'AC'];
	for (const text of expected) assert.ok(canvas.log.text.includes(text), text);
});

test('selection changes the drawing', () => {
	const styles = (selected) => {
		const canvas = fakeCanvas(400, 400);
		threads64(canvas, { ...SAMPLE, selected });
		return canvas.log.styles.join('|');
	};
	assert.notEqual(styles(-1), styles(10));
	assert.notEqual(styles(10), styles(17));
});

test('an unknown birth time omits AC', () => {
	const canvas = fakeCanvas(400, 400);
	const hit = threads64(canvas, { ...SAMPLE, asc: null });
	assert.ok(!canvas.log.text.includes('AC'));
	layout64(400, 400)
		.points(SAMPLE.longitudes, null)
		.forEach(({ x, y }, col) => assert.equal(hit(x, y), 49 + col));
});

test('missing positions and an unsized canvas are safe', () => {
	const hit = threads64(fakeCanvas(400, 400), { ...SAMPLE, longitudes: [NaN, 20] });
	const points = layout64(400, 400).points([NaN, 20], SAMPLE.asc);
	assert.equal(points[0], null);
	assert.equal(hit(points[1].x, points[1].y), 50);
	assert.equal(threads64(fakeCanvas(0, 0), SAMPLE)(10, 10), -1);
});

test('backing size follows device pixel ratio', () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true, writable: true });
	try {
		const canvas = fakeCanvas(301, 401);
		threads64(canvas, SAMPLE);
		assert.deepEqual([canvas.width, canvas.height], [602, 802]);
	} finally {
		if (previous) Object.defineProperty(globalThis, 'devicePixelRatio', previous);
		else delete globalThis.devicePixelRatio;
	}
});
