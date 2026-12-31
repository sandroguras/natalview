// tiles65.test.mjs: run with node --test tiles65.test.mjs (not yet executed by its author)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tiles65 } from './tiles65.mjs';

const LO_SHU = [8, 1, 6, 3, 5, 7, 4, 9, 2];
const SEAL = [
	[
		[0, 0],
		[1, 1],
		[2, 2]
	],
	[
		[2, 0],
		[1.5, 0.5],
		[0, 2]
	]
];

function fakeCanvas(width, height = width) {
	const log = { texts: [], points: [], strokes: 0 };
	const gradient = { addColorStop() {} };
	const ctx = {
		globalAlpha: 1,
		font: '',
		fillStyle: '',
		strokeStyle: '',
		lineWidth: 1,
		setTransform(...args) {
			log.transform = args;
		},
		createLinearGradient: () => gradient,
		createRadialGradient: () => gradient,
		beginPath() {},
		closePath() {},
		fill() {},
		fillRect() {},
		arc() {},
		ellipse() {},
		strokeText() {},
		stroke() {
			log.strokes++;
		},
		moveTo(x, y) {
			log.points.push([x, y]);
		},
		lineTo(x, y) {
			log.points.push([x, y]);
		},
		fillText(text, x, y) {
			const size = Number(/([\d.]+)px/.exec(ctx.font)[1]);
			log.texts.push({ text, x, y, size, alpha: ctx.globalAlpha });
		}
	};
	return { clientWidth: width, clientHeight: height, width: 0, height: 0, getContext: () => ctx, log };
}

function sequence(n) {
	return Array.from({ length: n * n }, (_, i) => i + 1);
}

// A shuffled but repeatable arrangement: 7919 is coprime to every n * n used here.
function shuffled(n) {
	return sequence(n).map((_, i) => ((i * 7919 + 3) % (n * n)) + 1);
}

function draw(size, options = {}) {
	const canvas = fakeCanvas(size);
	const hit = tiles65(canvas, {
		dark: true,
		roll: 0,
		tilt: 50,
		values: LO_SHU,
		paths: [],
		phase: 1,
		selected: -1,
		hover: -1,
		flat: false,
		showSums: false,
		...options
	});
	return { canvas, hit, ...canvas.log };
}

test('sizes the backing store by device pixel ratio', () => {
	const before = Object.getOwnPropertyDescriptor(globalThis, 'devicePixelRatio');
	Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
	try {
		const { canvas, transform } = draw(320);
		assert.equal(canvas.width, 640);
		assert.equal(canvas.height, 640);
		assert.deepEqual(transform, [2, 0, 0, 2, 0, 0]);
	} finally {
		if (before) Object.defineProperty(globalThis, 'devicePixelRatio', before);
		else delete globalThis.devicePixelRatio;
	}
});

test('returns a safe miss for a canvas without size or an invalid square', () => {
	assert.equal(draw(0).hit(0, 0), -1);
	assert.equal(draw(320, { values: [] }).hit(160, 160), -1);
	assert.equal(draw(320, { values: [1, 2, 3] }).hit(160, 160), -1);
});

test('flat hits match every numeral for all orders and sizes', () => {
	for (let n = 3; n <= 9; n++) {
		const values = shuffled(n);
		assert.equal(new Set(values).size, n * n);
		for (const size of [220, 480, 950]) {
			const { texts, hit } = draw(size, { values, flat: true });
			assert.equal(texts.length, n * n);
			for (const { text, x, y } of texts) {
				assert.equal(hit(x, y), values.indexOf(Number(text)), `n=${n} size=${size} value=${text}`);
			}
			assert.equal(hit(0, 0), -1);
			assert.equal(hit(size, size), -1);
			assert.equal(hit(-50, size / 2), -1);
			assert.equal(hit(NaN, NaN), -1);
		}
	}
});

test('flat view runs left to right and top to bottom, ignoring roll and tilt', () => {
	const a = draw(480, { flat: true, roll: 0, tilt: 88 });
	const b = draw(480, { flat: true, roll: 137, tilt: 20 });
	assert.deepEqual(a.texts, b.texts);
	const place = (i) => a.texts.find((t) => t.text === String(LO_SHU[i]));
	assert.ok(place(0).x < place(1).x && place(1).x < place(2).x);
	assert.ok(place(0).y < place(3).y && place(3).y < place(6).y);
	assert.ok(Math.abs(place(0).y - place(2).y) < 1e-6);
});

test('raised order-3 tiles are all reachable from every side', () => {
	for (const size of [220, 480, 950]) {
		for (let roll = -180; roll <= 180; roll += 15) {
			const { texts, hit } = draw(size, { roll, tilt: 70 });
			for (const { text, x, y } of texts) {
				assert.equal(hit(x, y), LO_SHU.indexOf(Number(text)), `size=${size} roll=${roll} value=${text}`);
			}
		}
	}
});

test('overlapping hits always resolve to the tile painted in front', () => {
	for (const n of [3, 6, 9]) {
		const values = shuffled(n);
		for (const size of [220, 600]) {
			for (const tilt of [15, 35, 60, 88]) {
				for (const roll of [-120, -35, 0, 45, 90, 200]) {
					const { texts, hit } = draw(size, { values, tilt, roll });
					const painted = texts.map((t) => values.indexOf(Number(t.text)));
					texts.forEach(({ x, y }, k) => {
						const found = painted.indexOf(hit(x, y));
						assert.ok(found >= k, `n=${n} tilt=${tilt} roll=${roll}: ${found} behind ${k}`);
					});
					const last = texts[texts.length - 1];
					assert.equal(hit(last.x, last.y), painted[painted.length - 1]);
				}
			}
		}
	}
});

test('higher values stand higher above the floor', () => {
	const values = sequence(3).reverse();
	const low = draw(480, { values, tilt: 15 });
	const y = (value) => low.texts.find((t) => t.text === String(value)).y;
	assert.ok(y(9) < y(8) + 1e-6 && y(8) < y(7) + 1e-6);
	assert.ok(y(9) < y(1));
});

test('geometry, threads and sums stay inside the canvas', () => {
	for (const n of [3, 9]) {
		const paths = [
			[
				[-0.5, -0.5],
				[n - 0.5, n - 0.5]
			],
			[
				[0, n - 1],
				[n - 1, 0]
			]
		];
		for (const size of [220, 950]) {
			for (const tilt of [15, 50, 88]) {
				for (let roll = 0; roll < 360; roll += 30) {
					const { points, texts } = draw(size, {
						values: shuffled(n),
						paths,
						tilt,
						roll,
						showSums: true,
						selected: 0
					});
					for (const [x, y] of points) {
						assert.ok(x >= 0 && x <= size && y >= 0 && y <= size, `point ${x},${y} of ${size}`);
					}
					for (const { text, x, y, size: font } of texts) {
						const w = text.length * font * 0.31;
						assert.ok(x - w >= 0 && x + w <= size, `label ${text} at x=${x} of ${size}`);
						assert.ok(y - font / 2 >= 0 && y + font / 2 <= size, `label ${text} at y=${y} of ${size}`);
					}
				}
			}
		}
	}
});

test('shows every row and column sum only when requested', () => {
	const sums = (options) => draw(480, options).texts.filter((t) => t.text === '15');
	assert.equal(sums({ showSums: false }).length, 0);
	assert.equal(sums({ showSums: true }).length, 6);
	assert.equal(sums({ showSums: true, flat: true }).length, 6);
});

test('lights the sums of the selected and hovered cells', () => {
	const lit = (options) =>
		draw(480, { showSums: true, ...options }).texts.filter((t) => t.text === '15' && t.alpha === 1).length;
	assert.equal(lit({}), 0);
	assert.equal(lit({ selected: 4 }), 2);
	assert.equal(lit({ hover: 4 }), 2);
	assert.equal(lit({ selected: 0, hover: 8 }), 4);
	assert.equal(lit({ selected: 99 }), 0);
});

test('reveals the threads progressively with phase', () => {
	const amount = (phase) => draw(480, { paths: SEAL, phase }).points.length;
	const bare = draw(480, { paths: [] });
	const hidden = draw(480, { paths: SEAL, phase: 0 });
	assert.equal(hidden.points.length, bare.points.length);
	assert.equal(hidden.strokes, bare.strokes);
	assert.ok(amount(0.25) > amount(0));
	assert.ok(amount(0.6) > amount(0.25));
	assert.ok(amount(1) > amount(0.6));
	assert.equal(amount(2), amount(1));
});

test('accepts empty, single-point and repeated-point paths', () => {
	const paths = [
		[],
		[[1, 1]],
		[
			[0, 0],
			[0, 0],
			[2, 0]
		]
	];
	for (const phase of [0, 0.5, 1]) {
		const { points } = draw(320, { paths, phase });
		assert.ok(points.flat().every(Number.isFinite));
	}
});

test('both themes share the same geometry', () => {
	const options = { paths: SEAL, roll: 30, showSums: true };
	const night = draw(480, { ...options, dark: true });
	const ivory = draw(480, { ...options, dark: false });
	assert.deepEqual(night.points, ivory.points);
	assert.deepEqual(night.texts, ivory.texts);
});
